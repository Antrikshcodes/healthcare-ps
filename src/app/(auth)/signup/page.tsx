import { AuthScreen, type AuthPageProps } from "@/features/auth/screen";
export const metadata = { title: "Create account" };
export default function Page(props: AuthPageProps) {
  return <AuthScreen {...props} mode="signup" />;
}
