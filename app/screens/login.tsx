import React, { useRef, useState } from "react";
import { createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import {
    Animated,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialIcons } from "@expo/vector-icons";
import { auth } from "../firebaseConfig";

export default function Login({ navigation }: any) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [resetVisible, setResetVisible] = useState(false);
    const [resetEmail, setResetEmail] = useState("");
    const [resetMessage, setResetMessage] = useState("");
    const [isLogin, setIsLogin] = useState(true);
    const { width: windowWidth } = useWindowDimensions();
    const horizontalPadding = 40;
    const cardWidth = Math.min(windowWidth - horizontalPadding, 420);

    const scale = useRef(new Animated.Value(1)).current;
    const animateTo = (toValue: number) => {
        Animated.spring(scale, {
            toValue,
            useNativeDriver: true,
            speed: 20,
            bounciness: 8,
        }).start();
    };

    React.useEffect(() => {
        const unsub = onAuthStateChanged(auth, (user) => {
            if (user) navigation.replace("Dashboard");
        });
        return () => unsub();
    }, [navigation]);

    const friendlyAuthError = (code?: string, message?: string) => {
        if (!code) return message || "Login failed";
        if (code === "auth/invalid-credential" || code === "auth/wrong-password") return "Wrong email or password";
        if (code === "auth/user-not-found") return "Account not found";
        if (code === "auth/invalid-email") return "Invalid email";
        return message || "Login failed";
    };

    const login = async () => {
        if (!email || !password) {
            setError("Please enter email and password");
            return;
        }
        setLoading(true);
        setError("");
        try {
            await signInWithEmailAndPassword(auth, email, password);
            navigation.replace("Dashboard");
        } catch (err: any) {
            setError(friendlyAuthError(err?.code, err?.message));
        } finally {
            setLoading(false);
        }
    };

    const register = async () => {
        if (!email || !password) {
            setError("Please enter email and password");
            return;
        }
        setLoading(true);
        setError("");
        try {
            await createUserWithEmailAndPassword(auth, email, password);
            navigation.replace("Dashboard");
        } catch (err: any) {
            setError(friendlyAuthError(err?.code, err?.message || "Registration failed"));
        } finally {
            setLoading(false);
        }
    };

    const requestReset = async () => {
        if (!resetEmail) {
            setResetMessage("Enter your email to reset password");
            return;
        }
        try {
            await sendPasswordResetEmail(auth, resetEmail);
            setResetMessage("Check your email for reset link.");
        } catch (err: any) {
            setResetMessage(friendlyAuthError(err?.code, err?.message || "Reset failed"));
        }
    };

    return (
        <LinearGradient colors={["#1F2937", "#0B1020"]} style={styles.safe}>
            <SafeAreaView style={{ flex: 1 }}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.container}
                >
                    <View style={styles.header}>
                        <View style={styles.logoBox}>
                            <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#fff' }}>SM</Text>
                        </View>
                        <Text style={styles.headerTitle}>{isLogin ? "Welcome back" : "Create Account"}</Text>
                        <Text style={styles.headerSubtitle}>{isLogin ? "Sign in to continue managing shifts" : "Sign up to get started"}</Text>
                    </View>

                    <View style={[styles.card, { width: cardWidth }]}>
                    <View style={styles.inputRow}>
                        <MaterialIcons name="email" size={20} color="#9CA3AF" style={styles.inputIcon} />
                        <TextInput
                            style={[styles.input, styles.inputWithIcon]}
                            placeholder="Email"
                            placeholderTextColor="#9CA3AF"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                    </View>

                    <View style={styles.inputRow}>
                        <MaterialIcons name="lock" size={20} color="#9CA3AF" style={styles.inputIcon} />
                        <TextInput
                            style={[styles.input, styles.inputWithIcon]}
                            placeholder="Password"
                            placeholderTextColor="#9CA3AF"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                        />
                    </View>

                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

                    {isLogin && (
                        <Pressable style={styles.forgotRow} onPress={() => { setResetVisible(true); setResetEmail(email); setResetMessage(""); }}>
                            <Text style={styles.forgotText}>Forgot password?</Text>
                        </Pressable>
                    )}

                    <Pressable
                        onPressIn={() => animateTo(0.97)}
                        onPressOut={() => animateTo(1)}
                        onPress={isLogin ? login : register}
                        disabled={loading}
                        style={{ marginTop: 6 }}
                    >
                        <Animated.View style={{ transform: [{ scale }] }}>
                            <LinearGradient
                                colors={["#7C3AED", "#5865F2"]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={[styles.primaryButton, { opacity: loading ? 0.6 : 1 }]}
                            >
                                <Text style={styles.primaryButtonText}>{loading ? "Please wait…" : (isLogin ? "Sign in" : "Sign up")}</Text>
                            </LinearGradient>
                        </Animated.View>
                    </Pressable>

                    <Pressable style={styles.linkRow} onPress={() => setIsLogin(!isLogin)} disabled={loading}>
                        <Text style={styles.linkText}>
                            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                        </Text>
                    </Pressable>
                    
                    <Text style={{ textAlign: 'center', color: '#4B5563', marginTop: 20, fontSize: 12 }}>v1.0.1</Text>
                </View>
            </KeyboardAvoidingView>

            <Modal visible={resetVisible} transparent animationType="fade" onRequestClose={() => setResetVisible(false)}>
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Reset Password</Text>
                        <TextInput
                            style={[styles.input, { width: "100%", backgroundColor: "#0d172e" }]}
                            placeholder="Your email"
                            placeholderTextColor="#9CA3AF"
                            value={resetEmail}
                            onChangeText={setResetEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />
                        {resetMessage ? <Text style={styles.errorText}>{resetMessage}</Text> : null}
                        <View style={{ flexDirection: "row", marginTop: 12, gap: 10 }}>
                            <TouchableOpacity style={[styles.modalButton, { backgroundColor: "#374151" }]} onPress={() => setResetVisible(false)}>
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.modalButton, { backgroundColor: "#5865F2" }]} onPress={requestReset}>
                                <Text style={styles.modalButtonText}>Send link</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1 },
    container: { flex: 1, padding: 20, justifyContent: "center", alignItems: "center" },
    header: { alignItems: "center", marginBottom: 24 },
    logoBox: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: "#3B82F6",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
        shadowColor: "#3B82F6",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 10,
    },
    logoText: { color: "#fff", fontWeight: "800", fontSize: 24, letterSpacing: 0.4 },
    headerTitle: { color: "#fff", fontSize: 28, fontWeight: "bold", marginTop: 6 },
    headerSubtitle: { color: "#9CA3AF", fontSize: 15, marginTop: 8, textAlign: "center" },
    card: {
        backgroundColor: "rgba(31, 41, 55, 0.7)",
        borderRadius: 24,
        padding: 32,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.05)",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.4,
        shadowRadius: 30,
        elevation: 20,
    },
    inputRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 12,
    },
    inputIcon: {
        position: "absolute",
        left: 12,
        zIndex: 2,
    },
    input: {
        height: 50,
        borderRadius: 25,
        backgroundColor: "#081226",
        color: "#fff",
        paddingHorizontal: 20,
        marginBottom: 0,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.04)",
        width: "100%",
    },
    inputWithIcon: {
        paddingLeft: 48,
    },
    primaryButton: {
        height: 50,
        borderRadius: 25,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 6,
    },
    primaryButtonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
    linkRow: { alignItems: "center", marginTop: 14 },
    linkText: { color: "#94A3B8", fontWeight: "600" },
    errorText: { color: "#FF6B6B", textAlign: "center", marginTop: 10 },
    forgotRow: { alignItems: "flex-end", marginTop: 8 },
    forgotText: { color: "#8AB4F8", fontWeight: "600" },
    modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", alignItems: "center", padding: 20 },
    modalCard: { backgroundColor: "#0F1724", padding: 18, borderRadius: 12, width: 320 },
    modalTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginBottom: 12 },
    modalButton: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: "center" },
    modalButtonText: { color: "#fff", fontWeight: "700" },
});
