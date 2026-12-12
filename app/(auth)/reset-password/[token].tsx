import React, { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { authApi, getApiErrorMessage } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/LoadingState";

const schema = z
  .object({
    password: z.string().min(6, "Password minimal 6 karakter"),
    confirmPassword: z.string().min(6, "Konfirmasi password wajib diisi"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  });

export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const router = useRouter();
  const colors = useTheme();
  const showToast = useToastStore((s) => s.showToast);

  const [checking, setChecking] = useState(true);
  const [validToken, setValidToken] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (!token) {
      setChecking(false);
      setValidToken(false);
      return;
    }
    authApi
      .checkResetToken(String(token))
      .then(() => setValidToken(true))
      .catch(() => setValidToken(false))
      .finally(() => setChecking(false));
  }, [token]);

  const onSubmit = async (values: z.infer<typeof schema>) => {
    try {
      await authApi.resetPassword(String(token), values.password);
      showToast("Password berhasil diperbarui. Silakan login.", "success");
      router.replace("/(auth)/login");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  if (checking) {
    return (
      <ScreenContainer>
        <LoadingState message="Memvalidasi token reset..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll keyboardAware edges={["top", "bottom"]}>
      <Text style={[styles.title, { color: colors.text }]}>Reset Password</Text>
      <Card>
        {!validToken ? (
          <>
            <Text style={[styles.invalidText, { color: colors.danger }]}>
              Token reset password tidak valid atau sudah kedaluwarsa.
            </Text>
            <Button
              title="Kembali ke Login"
              onPress={() => router.replace("/(auth)/login")}
              fullWidth
            />
          </>
        ) : (
          <>
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Password Baru"
                  isPassword
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.password?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Konfirmasi Password Baru"
                  isPassword
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.confirmPassword?.message}
                />
              )}
            />
            <Button
              title="Simpan Password Baru"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting}
              fullWidth
            />
          </>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: "800", marginBottom: 16 },
  invalidText: { fontSize: 14, marginBottom: 16, lineHeight: 20 },
});
