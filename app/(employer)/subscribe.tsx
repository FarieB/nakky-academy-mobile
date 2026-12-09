import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import API from "../../src/services/api";
import { useNakkyGooglePlayBilling } from "../../src/services/googlePlayBilling";

type Plan = {
  _id: string;
  name: string;
  price: number;
  durationDays: number;
  description?: string;
  features?: string[];
  googlePlayProductId?: string;
  googlePlayBasePlanId?: string;
  billingType: "subscription" | "one_time";
};

export default function SubscribeScreen() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const {
    connected,
    verifying,
    message,
    error,
    retryAvailable,
    retryVerification,
    purchaseEmployerPlan,
  } = useNakkyGooglePlayBilling();

  useEffect(() => {
    let mounted = true;
    API.get("/payments/google-play/config")
      .then((response) => {
        if (mounted) setPlans(response.data?.plans || []);
      })
      .catch((err: any) => {
        Alert.alert("Error", err?.response?.data?.message || "Failed to load subscription plans.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const handlePurchase = async (plan: Plan) => {
    try {
      await purchaseEmployerPlan(
        plan._id,
        plan.googlePlayProductId || "",
        plan.billingType,
        plan.googlePlayBasePlanId,
      );
    } catch (err: any) {
      Alert.alert("Google Play Billing", err?.message || "Unable to start the purchase.");
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#d81b60" /></View>;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Employer Subscriptions</Text>
      <Text style={styles.subtitle}>
        Choose a subscription to access candidate search and contact features. Monthly and annual plans renew automatically; the 120-day plan is a one-time purchase.
      </Text>

      {plans.map((plan) => (
        <View key={plan._id} style={styles.card}>
          <Text style={styles.planName}>{plan.name}</Text>
          <Text style={styles.price}>R{Number(plan.price).toFixed(2)}</Text>
          <Text style={styles.duration}>Valid for {plan.durationDays} days</Text>
          {plan.billingType === "subscription" ? (
            <Text style={styles.renewal}>Automatically renews until cancelled in Google Play.</Text>
          ) : (
            <Text style={styles.renewal}>One-time payment. Renew manually when it expires.</Text>
          )}
          {plan.description ? <Text style={styles.description}>{plan.description}</Text> : null}
          {plan.features?.map((feature, index) => (
            <Text key={index} style={styles.feature}>✓ {feature}</Text>
          ))}
          <TouchableOpacity
            style={[styles.button, (!connected || verifying || !plan.googlePlayProductId) && styles.disabled]}
            disabled={!connected || verifying || !plan.googlePlayProductId}
            onPress={() => handlePurchase(plan)}
          >
            <Text style={styles.buttonText}>
              {!plan.googlePlayProductId ? "Not configured yet" : verifying ? "Verifying..." : "Continue with Google Play"}
            </Text>
          </TouchableOpacity>
        </View>
      ))}

      {verifying ? <Text style={styles.status}>{message || "Verifying purchase..."}</Text> : null}
      {message && !verifying ? <Text style={styles.success}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {retryAvailable ? (
        <TouchableOpacity style={styles.retryButton} onPress={retryVerification} disabled={verifying}>
          <Text style={styles.retryText}>Retry purchase verification</Text>
        </TouchableOpacity>
      ) : null}
      {!connected ? <Text style={styles.status}>Connecting to Google Play...</Text> : null}
      <TouchableOpacity
        style={styles.manageButton}
        onPress={() => Linking.openURL("https://play.google.com/store/account/subscriptions")}
      >
        <Text style={styles.manageText}>Manage or cancel a subscription in Google Play</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
        <Text style={styles.secondaryText}>Back</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 10 },
  subtitle: { fontSize: 16, color: "#666", lineHeight: 23, marginBottom: 20 },
  card: { backgroundColor: "#f7f7f7", padding: 20, borderRadius: 15, marginBottom: 18 },
  planName: { fontSize: 22, fontWeight: "bold" },
  price: { fontSize: 27, fontWeight: "bold", color: "#d81b60", marginTop: 9 },
  duration: { fontSize: 15, color: "#666", marginTop: 5 },
  renewal: { color: "#555", marginTop: 9, lineHeight: 20 },
  description: { marginTop: 12, color: "#666", lineHeight: 21 },
  feature: { marginTop: 8, fontSize: 15 },
  button: { marginTop: 18, backgroundColor: "#d81b60", padding: 15, borderRadius: 10, alignItems: "center" },
  disabled: { opacity: 0.45 },
  buttonText: { color: "#fff", fontWeight: "bold" },
  manageButton: { padding: 14, borderWidth: 1, borderColor: "#d81b60", borderRadius: 10, marginTop: 8, alignItems: "center" },
  manageText: { color: "#d81b60", fontWeight: "600", textAlign: "center" },
  secondaryButton: { padding: 15, alignItems: "center" },
  secondaryText: { color: "#444", fontWeight: "600" },
  status: { color: "#555", textAlign: "center", marginVertical: 10 },
  success: { color: "#237a3b", textAlign: "center", marginVertical: 10 },
  error: { color: "#c62828", textAlign: "center", marginVertical: 10 },
  retryButton: { padding: 14, borderWidth: 1, borderColor: "#d81b60", borderRadius: 10, alignItems: "center", marginBottom: 12 },
  retryText: { color: "#d81b60", fontWeight: "bold" },
});
