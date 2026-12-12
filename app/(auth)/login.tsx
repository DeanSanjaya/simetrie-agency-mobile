import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, Moon, Sun } from "lucide-react-native";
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
        <View style={[styles.brandPill, { backgroundColor: colors.brandSoft }]}>
          <Lock size={14} color={colors.brand} />
          <Text style={[styles.brandPillText, { color: colors.brand }]}>
            Agency Management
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
        <Text style={[styles.title, { color: colors.text }]}>
          Masuk ke Akun Anda
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Kelola proyek, Kanban, invoice, klien, dan dompet bonus langsung dari ponsel Anda.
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
  brandPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  brandPillText: {
    fontSize: 12,
    fontWeight: "700",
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
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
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
