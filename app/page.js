import { redirect } from "next/navigation";
import { activeTemplateName } from "@/config/grid";

export default function Home() {
  redirect(`/${activeTemplateName}`);
}
