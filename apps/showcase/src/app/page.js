import HomePage from "@/components/HomePage/HomePage";
import placeholders from "@/configs/placeholders";

export const metadata = {
  title: "DataGrid | Complex data. Clear possibilities.",
  description: placeholders.home.introduction,
};

export default function Home() {
  return <HomePage />;
}