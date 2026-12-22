import { AuthScreen, type AuthPageProps } from "@/features/auth/screen";
export const metadata = { title: "Sign in" };
export default function Page(props: AuthPageProps) {
  return <AuthScreen {...props} mode="login" />;
}
