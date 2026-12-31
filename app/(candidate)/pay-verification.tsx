import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import API from "../../src/services/api";
import { useNakkyGooglePlayBilling } from "../../src/services/googlePlayBilling";

type CandidateBillingConfig = {
  productId: string | null;
  amount: number | null;
  billingType: "prepaid";
  basePlanId?: string | null;
};

export default function PayVerificationScreen() {
  const router = useRouter();
  const [config, setConfig] = useState<CandidateBillingConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const {
    connected,
    verifying,
    message,
    error,
    retryAvailable,
    retryVerification,
    purchaseCandidateVerification,
  } = useNakkyGooglePlayBilling();

  useEffect(() => {
    let mounted = true;
    API.get("/payments/google-play/config")
      .then((response) => {
        if (mounted) setConfig(response.data);
      })
      .catch((err: any) => {
        Alert.alert("Unable to load payment", err?.response?.data?.message || "Please try again later.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const handlePurchase = async () => {
    try {
      if (!config?.productId) {
        Alert.alert("Not available yet", "Candidate verification has not been configured in Google Play Console.");
        return;
      }
      await purchaseCandidateVerification(config.productId, config.basePlanId || undefined);
    } catch (err: any) {
      Alert.alert("Google Play Billing", err?.message || "Unable to start the purchase.");
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Candidate Verification</Text>
      <Text style={styles.subtitle}>
        Pay through Google Play to verify your candidate profile and activate 12 months of marketplace access.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Annual verification and marketplace access</Text>
        {loading ? (
          <ActivityIndicator color="#d81b60" />
        ) : (
          <Text style={styles.amount}>
            {config?.amount != null ? `R${config.amount.toFixed(2)}` : "Price unavailable"}
          </Text>
        )}
        <Text style={styles.note}>This is an annual subscription that automatically renews unless cancelled before the next billing date.
          .
        </Text>
      </View>

      {verifying ? <Text style={styles.status}>{message || "Verifying purchase..."}</Text> : null}
      {message && !verifying ? <Text style={styles.success}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {retryAvailable ? (
        <TouchableOpacity style={styles.retryButton} onPress={retryVerification} disabled={verifying}>
          <Text style={styles.retryText}>Retry purchase verification</Text>
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity
        style={[styles.button, (!connected || loading || verifying || !config?.productId) && styles.disabled]}
        disabled={!connected || loading || verifying || !config?.productId}
        onPress={handlePurchase}
      >
        <Text style={styles.buttonText}>
          {verifying ? "Verifying..." : connected ? "Pay with Google Play" : "Connecting to Google Play..."}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
        <Text style={styles.secondaryText}>Back</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { padding: 22, paddingBottom: 40 },
  title: { fontSize: 27, fontWeight: "bold", marginBottom: 10, color: "#171717" },
  subtitle: { fontSize: 16, color: "#666", lineHeight: 23, marginBottom: 22 },
  card: { backgroundColor: "#fdf1f7", padding: 24, borderRadius: 15, alignItems: "center", marginBottom: 20 },
  label: { color: "#555", fontSize: 15, textAlign: "center" },
  amount: { color: "#d81b60", fontSize: 36, fontWeight: "bold", marginTop: 12 },
  note: { color: "#666", fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 12 },
  button: { backgroundColor: "#d81b60", padding: 17, borderRadius: 12, alignItems: "center", marginTop: 12 },
  disabled: { opacity: 0.45 },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  secondaryButton: { padding: 15, alignItems: "center" },
  secondaryText: { color: "#444", fontWeight: "600" },
  status: { color: "#555", marginBottom: 12, textAlign: "center" },
  success: { color: "#237a3b", marginBottom: 12, textAlign: "center" },
  error: { color: "#c62828", marginBottom: 12, textAlign: "center" },
  retryButton: { padding: 14, borderWidth: 1, borderColor: "#d81b60", borderRadius: 10, alignItems: "center", marginBottom: 12 },
  retryText: { color: "#d81b60", fontWeight: "bold" },
});
