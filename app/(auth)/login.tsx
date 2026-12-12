import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Moon, Sun } from "lucide-react-native";
import { authApi, getApiErrorMessage } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme, useThemeStore } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { getDefaultRoute } from "@/utils/roles";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const router = useRouter();
  const colors = useTheme();
  const darkMode = useThemeStore((s) => s.darkMode);
  const toggleDarkMode = useThemeStore((s) => s.toggleDarkMode);
  const login = useAuthStore((s) => s.login);
  const showToast = useToastStore((s) => s.showToast);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginForm) => {
    try {
      const res = await authApi.login(values.email, values.password);
      await login(res.user, res.token);
      showToast(`Selamat datang kembali, ${res.user.name}!`, "success");
      router.replace(getDefaultRoute(res.user.role));
    } catch (err) {
      showToast(getApiErrorMessage(err, "Email atau password salah."), "error");
    }
  };

  return (
    <ScreenContainer scroll keyboardAware edges={["top", "bottom"]}>
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <Image
            source={require("../../assets/logo.webp")}
            style={styles.logoSmall}
            contentFit="contain"
          />
          <Text style={[styles.brandPillText, { color: colors.text }]}>
            Simetrie
          </Text>
        </View>
        <Pressable
          onPress={toggleDarkMode}
          style={[
            styles.themeBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {darkMode ? (
            <Sun size={18} color={colors.warning} />
          ) : (
            <Moon size={18} color={colors.textSecondary} />
          )}
        </Pressable>
      </View>

      <View style={styles.hero}>
        <Image
          source={require("../../assets/logo.webp")}
          style={styles.logoHero}
          contentFit="contain"
        />
        <Text style={[styles.title, { color: colors.text }]}>Simetrie</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Management & Workflow System
        </Text>
      </View>

      <Card style={styles.card}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Email"
              placeholder="nama@agency.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Password"
              placeholder="Masukkan password"
              isPassword
              autoCapitalize="none"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.password?.message}
            />
          )}
        />

        <Pressable
          onPress={() => router.push("/(auth)/forgot-password")}
          style={styles.forgotLink}
        >
          <Text style={[styles.forgotText, { color: colors.brand }]}>
            Lupa password?
          </Text>
        </Pressable>

        <Button
          title="Masuk"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting}
          fullWidth
          size="lg"
        />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 28,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoSmall: {
    width: 26,
    height: 26,
  },
  logoHero: {
    width: 64,
    height: 64,
    alignSelf: "center",
    marginBottom: 8,
  },
  brandPillText: {
    fontSize: 16,
    fontWeight: "800",
  },
  themeBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    marginBottom: 4,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  card: {
    padding: 20,
  },
  forgotLink: {
    alignSelf: "flex-end",
    marginBottom: 18,
    marginTop: -4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
