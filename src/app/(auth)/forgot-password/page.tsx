import { AuthScreen, type AuthPageProps } from "@/features/auth/screen";
export const metadata = { title: "Forgot password" };
export default function Page(props: AuthPageProps) {
  return <AuthScreen {...props} mode="forgot" />;
}
