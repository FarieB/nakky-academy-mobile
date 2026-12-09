import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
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

type CoursePaymentInfo = {
  _id: string;
  title: string;
  price: number;
  googlePlayProductId: string | null;
};

export default function PayCourseScreen() {
  const router = useRouter();
  const { courseId } = useLocalSearchParams<{ courseId?: string }>();
  const [course, setCourse] = useState<CoursePaymentInfo | null>(null);
  const [alreadyPaid, setAlreadyPaid] = useState(false);
  const [loading, setLoading] = useState(true);
  const {
    connected,
    verifying,
    message,
    error,
    retryAvailable,
    retryVerification,
    purchaseCourse,
  } = useNakkyGooglePlayBilling();

  useEffect(() => {
    let mounted = true;
    if (!courseId) {
      setLoading(false);
      Alert.alert("Course unavailable", "Course information is missing.");
      return;
    }
    API.get(`/payments/course/${String(courseId)}`)
      .then((response) => {
        if (!mounted) return;
        const data = response.data;
        setCourse(data.course);
        setAlreadyPaid(data.enrollment?.paymentStatus === "paid");
      })
      .catch((err: any) => {
        if (mounted) Alert.alert("Error", err?.response?.data?.message || "Unable to load course information.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [courseId]);

  const handlePurchase = async () => {
    try {
      if (!courseId || !course?.googlePlayProductId) {
        Alert.alert("Not available yet", "This course has not been configured in Google Play Console.");
        return;
      }
      await purchaseCourse(String(courseId), course.googlePlayProductId);
    } catch (err: any) {
      Alert.alert("Google Play Billing", err?.message || "Unable to start the purchase.");
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#d81b60" /></View>;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Course Payment</Text>
      <Text style={styles.courseTitle}>{course?.title || "Course"}</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Course fee</Text>
        <Text style={styles.amount}>R{Number(course?.price ?? 1420).toFixed(2)}</Text>
        <Text style={styles.note}>One-time payment. Once purchased, your course access remains available.</Text>
      </View>

      {alreadyPaid ? (
        <View style={styles.successCard}>
          <Text style={styles.success}>You already have access to this course.</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.replace({ pathname: "/(student)/course-details", params: { id: String(courseId) } })}>
            <Text style={styles.buttonText}>Go to Course</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={[styles.button, (!connected || verifying || !course?.googlePlayProductId) && styles.disabled]}
          disabled={!connected || verifying || !course?.googlePlayProductId}
          onPress={handlePurchase}
        >
          <Text style={styles.buttonText}>
            {!course?.googlePlayProductId ? "Not configured yet" : verifying ? "Verifying payment..." : connected ? "Pay with Google Play" : "Connecting to Google Play..."}
          </Text>
        </TouchableOpacity>
      )}

      {verifying ? <Text style={styles.status}>{message || "Verifying purchase..."}</Text> : null}
      {message && !verifying ? <Text style={styles.success}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {retryAvailable ? (
        <TouchableOpacity style={styles.retryButton} onPress={retryVerification} disabled={verifying}>
          <Text style={styles.retryText}>Retry purchase verification</Text>
        </TouchableOpacity>
      ) : null}
      <Text style={styles.noteBottom}>Your course unlocks only after Nakky Academy verifies the purchase with Google Play.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 27, fontWeight: "bold", marginBottom: 8 },
  courseTitle: { fontSize: 17, color: "#666", marginBottom: 20 },
  card: { backgroundColor: "#fdf1f7", padding: 24, borderRadius: 15, alignItems: "center", marginBottom: 20 },
  label: { color: "#555", fontSize: 16 },
  amount: { color: "#d81b60", fontSize: 38, fontWeight: "bold", marginTop: 8 },
  note: { color: "#666", lineHeight: 21, textAlign: "center", marginTop: 12 },
  noteBottom: { color: "#777", textAlign: "center", lineHeight: 20, marginTop: 20 },
  button: { backgroundColor: "#d81b60", padding: 17, borderRadius: 12, alignItems: "center", marginTop: 10 },
  disabled: { opacity: 0.45 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  successCard: { backgroundColor: "#e8f5e9", padding: 18, borderRadius: 12 },
  success: { color: "#237a3b", textAlign: "center", marginVertical: 10 },
  status: { color: "#555", textAlign: "center", marginTop: 14 },
  error: { color: "#c62828", textAlign: "center", marginTop: 14 },
  retryButton: { padding: 14, borderWidth: 1, borderColor: "#d81b60", borderRadius: 10, alignItems: "center", marginTop: 12 },
  retryText: { color: "#d81b60", fontWeight: "bold" },
});
