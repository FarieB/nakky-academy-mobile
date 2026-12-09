import { useCallback, useRef, useState } from "react";
import { Platform } from "react-native";
import {
  fetchProducts as fetchStoreProducts,
  useIAP,
} from "expo-iap";
import API from "./api";

type PurchaseContext = {
  purchaseType: "course" | "employer_subscription" | "candidate_verification";
  courseId?: string;
  planId?: string;
  isConsumable: boolean;
  isSubscription: boolean;
};

export function useNakkyGooglePlayBilling() {
  const pendingPurchase = useRef<PurchaseContext | null>(null);
  const lastPurchase = useRef<any>(null);
  const finishTransactionRef = useRef<any>(null);
  const [retryAvailable, setRetryAvailable] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const onPurchaseSuccess = useCallback(async (purchase: any) => {
    const context = pendingPurchase.current;
    if (!context) {
      setError("A purchase was received, but its Nakky Academy order details were not found. Please contact support before trying again.");
      return;
    }

    if (!purchase.purchaseToken || !purchase.productId) {
      setError("Google Play did not return the purchase token. The purchase has not been applied.");
      return;
    }

    setVerifying(true);
    setError("");
    setMessage("Confirming your purchase securely with Google Play...");

    try {
      await API.post("/payments/google-play/verify", {
        purchaseToken: purchase.purchaseToken,
        productId: purchase.productId,
        purchaseType: context.purchaseType,
        courseId: context.courseId,
        planId: context.planId,
      });

      // Finish/acknowledge only after the backend confirms the entitlement.
      await finishTransactionRef.current?.({
        purchase,
        isConsumable: context.isConsumable,
      });

      pendingPurchase.current = null;
      lastPurchase.current = null;
      setRetryAvailable(false);
      setMessage("Payment verified successfully. Your Nakky Academy access has been updated.");
    } catch (err: any) {
      const serverMessage =
        err?.response?.data?.message ||
        err?.message ||
        "We could not verify this purchase. Please try again.";
      lastPurchase.current = purchase;
      setRetryAvailable(true);
      setError(serverMessage);
      setMessage("");
    } finally {
      setVerifying(false);
    }
  }, []);

  const onPurchaseError = useCallback((purchaseError: any) => {
    const messageText = purchaseError?.message || "Google Play could not complete the purchase.";
    setError(messageText);
    setMessage("");
    pendingPurchase.current = null;
    lastPurchase.current = null;
    setRetryAvailable(false);
  }, []);

  const iap = useIAP({
    onPurchaseSuccess,
    onPurchaseError,
  });

  finishTransactionRef.current = iap.finishTransaction;

  const retryVerification = useCallback(() => {
    if (lastPurchase.current && pendingPurchase.current) {
      void onPurchaseSuccess(lastPurchase.current);
    }
  }, [onPurchaseSuccess]);

  const startPurchase = useCallback(async (
    productId: string,
    context: PurchaseContext,
    basePlanId?: string,
  ) => {
    if (Platform.OS !== "android") {
      throw new Error("Google Play Billing is available in the Android app only.");
    }
    if (!iap.connected) {
      throw new Error("Connecting to Google Play. Please wait a moment and try again.");
    }
    if (!productId) {
      throw new Error("This item has not been configured in Google Play Console yet.");
    }

    setError("");
    setMessage("");
    pendingPurchase.current = context;

    try {
      if (context.isSubscription) {
        const items = await fetchStoreProducts({
          skus: [productId],
          type: "subs",
        });
        const storeProduct: any = items?.find((item: any) => item.id === productId);
        const offers: any[] = storeProduct?.subscriptionOffers || [];
        const offer = offers.find((item: any) =>
          !basePlanId || item.basePlanIdAndroid === basePlanId
        ) || offers[0];
        const offerToken = offer?.offerTokenAndroid || offer?.offerToken;

        if (!offerToken) {
          throw new Error("The selected Google Play subscription offer is unavailable. Check its base plan in Play Console.");
        }

        await iap.requestPurchase({
          request: {
            google: {
              skus: [productId],
              subscriptionOffers: [{ sku: productId, offerToken }],
            },
          },
          type: "subs",
        });
        return;
      }

      await iap.requestPurchase({
        request: {
          google: { skus: [productId] },
        },
        type: "in-app",
      });
    } catch (error) {
      pendingPurchase.current = null;
      throw error;
    }
  }, [iap.connected, iap.requestPurchase]);

  const purchaseCourse = useCallback((courseId: string, productId: string) =>
    startPurchase(productId, {
      purchaseType: "course",
      courseId,
      isConsumable: false,
      isSubscription: false,
    }), [startPurchase]);

  const purchaseCandidateVerification = useCallback((productId: string, basePlanId?: string) =>
    startPurchase(productId, {
      purchaseType: "candidate_verification",
      isConsumable: false,
      isSubscription: true,
    }, basePlanId), [startPurchase]);

  const purchaseEmployerPlan = useCallback((
    planId: string,
    productId: string,
    billingType: "subscription" | "one_time",
    basePlanId?: string,
  ) => startPurchase(productId, {
    purchaseType: "employer_subscription",
    planId,
    isConsumable: billingType === "one_time",
    isSubscription: billingType === "subscription",
  }, billingType === "subscription" ? basePlanId : undefined), [startPurchase]);

  return {
    connected: iap.connected,
    verifying,
    message,
    error,
    retryAvailable,
    retryVerification,
    clearStatus: () => {
      setMessage("");
      setError("");
    },
    purchaseCourse,
    purchaseCandidateVerification,
    purchaseEmployerPlan,
  };
}
