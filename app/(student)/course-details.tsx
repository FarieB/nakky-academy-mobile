import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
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

export default function CourseDetails() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const [loading, setLoading] = useState(true);

  const [course, setCourse] = useState<any>(null);
  const [paymentDetails, setPaymentDetails] = useState<any>(null);

  const [enrolled, setEnrolled] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);

  // =====================================================
  // AUTH HEADER
  // =====================================================

  const setupAuth = async () => {
    const token = await AsyncStorage.getItem("token");

    if (!token) {
      throw new Error("SESSION_EXPIRED");
    }

    API.defaults.headers.common.Authorization = `Bearer ${token}`;

    return token;
  };

  // =====================================================
  // LOAD COURSE
  // =====================================================

  const loadCourse = useCallback(async () => {
    try {
      setLoading(true);

      await setupAuth();

      if (!id) {
        throw new Error("Course ID is missing.");
      }

      // -----------------------------------------
      // LOAD COURSE
      // -----------------------------------------

      const courseResponse = await API.get(`/courses/${id}`);

      const courseData = courseResponse.data;

      setCourse(courseData);

      setEnrolled(courseData?.isEnrolled === true);

      if (courseData?.paymentStatus) {
        setPaymentStatus(courseData.paymentStatus);
      }

      // -----------------------------------------
      // LOAD EXISTING PAYMENT
      // -----------------------------------------
      //
      // IMPORTANT:
      // This does NOT create a new payment.
      //
      // It retrieves the student's existing payment
      // for this course.
      // -----------------------------------------

      try {
        const paymentResponse = await API.get(
          `/payments/course/${id}`
        );

        console.log(
          "COURSE PAYMENT STATUS:",
          paymentResponse.data
        );

        setPaymentDetails(paymentResponse.data);

        if (paymentResponse.data?.payment) {
          setPaymentStatus(
            paymentResponse.data.payment.status
          );
        }

        if (paymentResponse.data?.enrollment?.paymentStatus) {
          setPaymentStatus(
            paymentResponse.data.enrollment.paymentStatus
          );
        }
      } catch (paymentError: any) {
        // A student who has never attempted payment
        // may legitimately have no payment yet.

        console.log(
          "NO EXISTING COURSE PAYMENT:",
          paymentError?.response?.data ||
            paymentError?.message
        );

        setPaymentDetails(null);
      }
    } catch (err: any) {
      console.log(
        "LOAD COURSE ERROR:",
        err?.response?.data || err?.message
      );

      if (err?.message === "SESSION_EXPIRED") {
        Alert.alert(
          "Login Required",
          "Please log in again."
        );

        return;
      }

      Alert.alert(
        "Error",
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load course."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  // =====================================================
  // REFRESH WHEN SCREEN BECOMES ACTIVE
  // =====================================================

  useFocusEffect(
    useCallback(() => {
      loadCourse();
    }, [loadCourse])
  );

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#E91E63"
        />

        <Text style={styles.loadingText}>
          Loading course...
        </Text>
      </View>
    );
  }

  // =====================================================
  // COURSE NOT FOUND
  // =====================================================

  if (!course) {
    return (
      <View style={styles.center}>
        <Text>Course not found.</Text>
      </View>
    );
  }

  // =====================================================
  // PAYMENT STATUS
  // =====================================================

  const enrollment = paymentDetails?.enrollment || null;
  const payment = paymentDetails?.payment || null;

  const isPaid =
    payment?.status === "paid" ||
    enrollment?.paymentStatus === "paid" ||
    paymentStatus === "paid" ||
    course?.paymentStatus === "paid";

  // =====================================================
  // MAIN SCREEN
  // =====================================================

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* ========================================= */}
      {/* COURSE HEADER */}
      {/* ========================================= */}

      <View style={styles.banner}>
        <Text style={styles.bannerEmoji}>
          📚
        </Text>

        <Text style={styles.title}>
          {course.title}
        </Text>

        <Text style={styles.category}>
          {course.category}
        </Text>
      </View>

      {/* ========================================= */}
      {/* ABOUT COURSE */}
      {/* ========================================= */}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          About this course
        </Text>

        <Text style={styles.description}>
          {course.description}
        </Text>
      </View>

      {/* ========================================= */}
      {/* COURSE STATISTICS */}
      {/* ========================================= */}

      <View style={styles.statsCard}>
        <View style={styles.stat}>
          <Text style={styles.statNumber}>
            {course.content?.length || 0}
          </Text>

          <Text style={styles.statLabel}>
            Lessons
          </Text>
        </View>

        <View style={styles.stat}>
          <Text style={styles.statNumber}>
            {course.duration || 0}
          </Text>

          <Text style={styles.statLabel}>
            Hours
          </Text>
        </View>

        <View style={styles.stat}>
          <Text style={styles.statNumber}>
            {course.level || "All"}
          </Text>

          <Text style={styles.statLabel}>
            Level
          </Text>
        </View>
      </View>

      {/* ========================================= */}
      {/* PRICE */}
      {/* ========================================= */}

      <View style={styles.priceCard}>
        <Text style={styles.priceLabel}>
          Course Price
        </Text>

        <Text style={styles.price}>
          R
          {Number(
            course.price || 1200
          ).toLocaleString()}
        </Text>

        <Text style={styles.fullPaymentText}>
          Full payment is required before you
          can access this course.
        </Text>
      </View>

      {/* ========================================= */}
      {/* COURSE FEATURES */}
      {/* ========================================= */}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Course Includes
        </Text>

        <Text style={styles.feature}>
          🎥 Video Lessons
        </Text>

        <Text style={styles.feature}>
          📚 Learning Material
        </Text>

        <Text style={styles.feature}>
          📈 Progress Tracking
        </Text>

        <Text style={styles.feature}>
          📝 Module Assignments
        </Text>

        <Text style={styles.feature}>
          🏆 Certificate of Completion
        </Text>

        <Text style={styles.feature}>
          ♾ Lifetime Access
        </Text>
      </View>

      {/* ========================================= */}
      {/* GOOGLE PLAY PAYMENT */}
      {!isPaid && (
        <View style={styles.paymentRequiredCard}>
          <Text style={styles.paymentRequiredTitle}>
            💳 Payment Required
          </Text>

          <Text style={styles.paymentRequiredText}>
            Complete your course payment securely through Google Play
            to unlock lifetime access to your course.
          </Text>

          <TouchableOpacity
            style={styles.buyButton}
            onPress={() =>
              router.push({
                pathname: "/(student)/pay-course",
                params: { courseId: course._id },
              } as any)
            }
          >
            <Text style={styles.buyText}>
              Pay R{Number(course.price || 1420).toLocaleString()} with Google Play
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ========================================= */}
      {/* PAID */}
      {/* ========================================= */}

      {isPaid && (
        <View style={styles.paidCard}>
          <Text style={styles.paidTitle}>
            ✅ Payment Approved
          </Text>

          <Text style={styles.paidText}>
            Your payment has been verified.
            You now have access to the course.
          </Text>

          <TouchableOpacity
            style={styles.learnButton}
            onPress={() =>
              router.push({
                pathname:
                  "/(student)/course-player",
                params: {
                  id: course._id,
                },
              } as any)
            }
          >
            <Text style={styles.learnText}>
              ▶ Start Learning
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ========================================= */}
      {/* BACK */}
      {/* ========================================= */}

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>
          Back
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },

  loadingText: {
    marginTop: 12,
    color: "#666666",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  banner: {
    backgroundColor: "#E91E63",
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 20,
    alignItems: "center",
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  bannerEmoji: {
    fontSize: 60,
    marginBottom: 10,
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF",
    textAlign: "center",
  },

  category: {
    marginTop: 10,
    fontSize: 16,
    color: "#FFFFFF",
    opacity: 0.9,
  },

  card: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 15,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#222222",
  },

  description: {
    fontSize: 16,
    color: "#666666",
    lineHeight: 24,
  },

  statsCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 20,
    paddingVertical: 20,
    borderRadius: 15,
    flexDirection: "row",
    justifyContent: "space-around",
    elevation: 2,
  },

  stat: {
    alignItems: "center",
    flex: 1,
  },

  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#E91E63",
    textAlign: "center",
  },

  statLabel: {
    marginTop: 5,
    color: "#777777",
    fontSize: 13,
    textAlign: "center",
  },

  priceCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    elevation: 2,
  },

  priceLabel: {
    fontSize: 16,
    color: "#777777",
  },

  price: {
    marginTop: 8,
    fontSize: 34,
    fontWeight: "bold",
    color: "#4CAF50",
  },

  fullPaymentText: {
    marginTop: 10,
    textAlign: "center",
    color: "#777777",
    fontSize: 14,
  },

  feature: {
    fontSize: 16,
    marginBottom: 12,
    color: "#444444",
  },

  // =========================================
  // PAYMENT
  // =========================================

  paymentCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 15,
    elevation: 3,
  },

  paymentTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#E91E63",
    marginBottom: 10,
  },

  paymentNotice: {
    fontSize: 15,
    color: "#666666",
    lineHeight: 22,
    marginBottom: 15,
  },

  paymentRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },

  paymentLabel: {
    fontSize: 13,
    color: "#888888",
  },

  paymentValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#222222",
    marginTop: 3,
  },

  amountBox: {
    backgroundColor: "#E8F5E9",
    padding: 15,
    borderRadius: 12,
    marginTop: 20,
    alignItems: "center",
  },

  amountLabel: {
    fontSize: 14,
    color: "#388E3C",
  },

  amount: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2E7D32",
    marginTop: 5,
  },

  referenceBox: {
    backgroundColor: "#FFF3F7",
    padding: 15,
    borderRadius: 12,
    marginTop: 15,
    alignItems: "center",
  },

  referenceLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#E91E63",
    textAlign: "center",
  },

  reference: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#222222",
    marginTop: 8,
    textAlign: "center",
  },

  copyButton: {
    backgroundColor: "#E91E63",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 12,
  },

  copyButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },

  referenceNotice: {
    fontSize: 13,
    color: "#777777",
    marginTop: 10,
    textAlign: "center",
    lineHeight: 19,
  },

  pendingBox: {
    backgroundColor: "#FFF8E1",
    padding: 15,
    borderRadius: 12,
    marginTop: 15,
  },

  pendingTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#F57C00",
    marginBottom: 5,
  },

  pendingText: {
    fontSize: 14,
    color: "#666666",
    lineHeight: 20,
  },

  proofButton: {
    backgroundColor: "#1976D2",
    marginTop: 15,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },

  proofButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },

  // =========================================
  // REJECTED
  // =========================================

  rejectedCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 15,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#FFCDD2",
  },

  rejectedTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#D32F2F",
    marginBottom: 10,
  },

  rejectedText: {
    fontSize: 15,
    color: "#666666",
    lineHeight: 22,
  },

  notesBox: {
    backgroundColor: "#FFF3E0",
    padding: 12,
    borderRadius: 10,
    marginTop: 15,
  },

  notesLabel: {
    fontWeight: "bold",
    color: "#E65100",
    marginBottom: 5,
  },

  notesText: {
    color: "#555555",
    lineHeight: 20,
  },

  // =========================================
  // PAYMENT REQUIRED
  // =========================================

  paymentRequiredCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 15,
    elevation: 3,
  },

  paymentRequiredTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#E91E63",
    marginBottom: 8,
  },

  paymentRequiredText: {
    fontSize: 15,
    color: "#666666",
    lineHeight: 22,
    marginBottom: 5,
  },

  // =========================================
  // PAID
  // =========================================

  paidCard: {
    backgroundColor: "#E8F5E9",
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 15,
    elevation: 3,
  },

  paidTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 8,
  },

  paidText: {
    fontSize: 15,
    color: "#555555",
    lineHeight: 22,
  },

  // =========================================
  // BUTTONS
  // =========================================

  buyButton: {
    backgroundColor: "#E91E63",
    marginTop: 20,
    paddingVertical: 17,
    borderRadius: 13,
    alignItems: "center",
    elevation: 3,
  },

  buyText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    textAlign: "center",
  },

  learnButton: {
    backgroundColor: "#4CAF50",
    marginTop: 20,
    paddingVertical: 18,
    borderRadius: 13,
    alignItems: "center",
    elevation: 3,
  },

  learnText: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
  },

  backButton: {
    backgroundColor: "#757575",
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 40,
    paddingVertical: 16,
    borderRadius: 15,
    alignItems: "center",
  },

  backText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
});