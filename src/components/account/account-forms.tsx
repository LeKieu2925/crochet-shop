"use client";

import { useActionState } from "react";
import { Alert, Button, PasswordInput, Stack, TextInput, Textarea } from "@mantine/core";
import Link from "next/link";
import {
  signInAction,
  signOutAction,
  signUpAction,
  updatePasswordAction,
  updateProfileAction,
  removeFavoriteAction,
} from "@/app/account/actions";
import type { AccountActionState } from "@/types/account";
import type { FavoriteItem } from "@/services/account.service";
import styles from "@/app/account/account.module.css";

function Feedback({ state }: { state: AccountActionState }) {
  if (!state) return null;
  return (
    <Alert color={state.kind === "error" ? "red" : "green"} role="status">
      {state.message}
    </Alert>
  );
}

export function SignInForm({ nextPath, adminLogin = false }: { nextPath: string; adminLogin?: boolean }) {
  const [state, action, pending] = useActionState(signInAction, null);

  return (
    <form action={action} className={styles.form}>
      <input type="hidden" name="next" value={nextPath} />
      <Stack gap="md">
        <Feedback state={state} />
        <TextInput name="email" label="Email" type="email" autoComplete="email" required />
        <PasswordInput name="password" label="Mật khẩu" autoComplete="current-password" required />
        <Button type="submit" loading={pending} fullWidth>
          Đăng nhập
        </Button>
        {adminLogin ? (
          <p className={styles.formFooter}>
            Dành cho khách hàng? <Link href="/account/login">Đăng nhập tài khoản khách</Link>
          </p>
        ) : (
          <p className={styles.formFooter}>
            Chưa có tài khoản? <Link href="/account/register">Đăng ký</Link>
          </p>
        )}
      </Stack>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUpAction, null);

  return (
    <form action={action} className={styles.form}>
      <Stack gap="md">
        <Feedback state={state} />
        <TextInput name="full_name" label="Họ và tên" autoComplete="name" maxLength={100} required />
        <TextInput name="email" label="Email" type="email" autoComplete="email" required />
        <PasswordInput name="password" label="Mật khẩu (ít nhất 8 ký tự)" autoComplete="new-password" minLength={8} required />
        <PasswordInput name="confirm_password" label="Nhập lại mật khẩu" autoComplete="new-password" minLength={8} required />
        <Button type="submit" loading={pending} fullWidth>
          Tạo tài khoản
        </Button>
        <p className={styles.formFooter}>
          Đã có tài khoản? <Link href="/account/login">Đăng nhập</Link>
        </p>
      </Stack>
    </form>
  );
}

export function ProfileForm({
  fullName,
  phone,
  defaultAddress,
}: {
  fullName: string;
  phone: string | null;
  defaultAddress: string | null;
}) {
  const [state, action, pending] = useActionState(updateProfileAction, null);

  return (
    <form action={action} className={styles.form}>
      <Stack gap="md">
        <Feedback state={state} />
        <TextInput name="full_name" label="Họ và tên" defaultValue={fullName} maxLength={100} required />
        <TextInput name="phone" label="Số điện thoại" type="tel" defaultValue={phone ?? ""} maxLength={20} />
        <Textarea name="default_address" label="Địa chỉ mặc định" defaultValue={defaultAddress ?? ""} autosize minRows={2} maxRows={4} />
        <Button type="submit" loading={pending}>
          Lưu hồ sơ
        </Button>
      </Stack>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, null);

  return (
    <form action={action} className={styles.form}>
      <Stack gap="md">
        <Feedback state={state} />
        <PasswordInput name="password" label="Mật khẩu mới" autoComplete="new-password" minLength={8} required />
        <PasswordInput name="confirm_password" label="Xác nhận mật khẩu mới" autoComplete="new-password" minLength={8} required />
        <Button type="submit" variant="light" loading={pending}>
          Đổi mật khẩu
        </Button>
      </Stack>
    </form>
  );
}

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="subtle" color="gray">
        Đăng xuất
      </Button>
    </form>
  );
}

export function FavoriteList({ items }: { items: FavoriteItem[] }) {
  const [state, action, pending] = useActionState(removeFavoriteAction, null);

  if (items.length === 0) {
    return <p className={styles.emptyMessage}>Bạn chưa lưu nội dung yêu thích nào.</p>;
  }

  return (
    <Stack gap="sm">
      <Feedback state={state} />
      <ul className={styles.favoriteList}>
        {items.map((item) => (
          <li key={`${item.kind}-${item.id}`} className={styles.favoriteItem}>
            <div>
              <strong>{item.title}</strong>
              <span>{item.kind === "product" ? "Sản phẩm" : item.kind === "lesson" ? "Bài hướng dẫn" : "Chart"}</span>
            </div>
            <form action={action}>
              <input type="hidden" name="favorite_id" value={item.id} />
              <input type="hidden" name="kind" value={item.kind} />
              <Button type="submit" variant="subtle" color="red" size="compact-sm" loading={pending}>
                Xóa
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </Stack>
  );
}
