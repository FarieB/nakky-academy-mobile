
import { useRouter } from "expo-router";
import {
  Alert,
  Linking,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const supportContacts = [
  {
    title: "Technical Support",
    email: "help@nakkyacademy.co.za",
    description:
      "For app problems, login difficulties, payment issues and technical assistance.",
  },
  {
    title: "General Enquiries",
    email: "enquiry@nakkyacademy.co.za",
    description:
      "For questions about courses, caregiver training, placements and our services.",
  },
  {
    title: "Account & Privacy Support",
    email: "helpdesk@nakkyacademy.co.za",
    description:
      "For account-related assistance, privacy requests, complaints and personal information enquiries.",
  },
];

export default function HelpSupportScreen() {
  const router = useRouter();

  const contactSupport = async (email: string) => {
    try {
      await Linking.openURL(`mailto:${email}`);
    } catch (error) {
      Alert.alert(
        "Unable to open email",
        `Please email us directly at ${email}.`
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹  Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.heading}>Help & Support</Text>
          <Text style={styles.subtitle}>
            We're here to help. Choose the appropriate
            support contact below.
          </Text>
        </View>

        {supportContacts.map((contact) => (
          <View key={contact.email} style={styles.card}>
            <Text style={styles.cardTitle}>
              {contact.title}
            </Text>

            <Text style={styles.description}>
              {contact.description}
            </Text>

            <TouchableOpacity
              style={styles.emailButton}
              onPress={() => contactSupport(contact.email)}
            >
              <Text style={styles.emailText}>
                {contact.email}
              </Text>
            </TouchableOpacity>
          </View>
        ))}

        <Text style={styles.footer}>
          Nakky Academy{"\n"}
          Training • Verification • Caregiver Placement
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F8",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  backButton: {
    alignSelf: "flex-start",
    paddingVertical: 10,
    paddingRight: 15,
  },
  backText: {
    color: "#C2185B",
    fontSize: 16,
    fontWeight: "600",
  },
  header: {
    marginTop: 15,
    marginBottom: 25,
  },
  heading: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#C2185B",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: "#555555",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#EEEEEE",
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#222222",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: "#666666",
    marginBottom: 14,
  },
  emailButton: {
    backgroundColor: "#C2185B",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  emailText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  footer: {
    textAlign: "center",
    color: "#777777",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 20,
  },
});
