import { Activity, Network, Layers, Building2, LayoutGrid, FlaskConical, Brain, Stethoscope, History, Sigma, Scale, Database, BookOpen, Trophy, AlertTriangle } from "lucide-react";
export const navGroups = [
  { label: "Overview", items: [{ title: "Command Centre", url: "/", icon: Activity }] },
  { label: "Federated Intelligence", items: [
    { title: "Network Architecture", url: "/network", icon: Network },
    { title: "Knowledge Aggregation", url: "/aggregation", icon: Layers },
    { title: "Hospital Analytics", url: "/hospitals", icon: Building2 },
  ] },
  { label: "Predictive Analytics", items: [
    { title: "Model Catalogue", url: "/models", icon: LayoutGrid },
    { title: "Model Laboratory", url: "/laboratory", icon: FlaskConical },
    { title: "Model Intelligence", url: "/intelligence", icon: Brain },
  ] },
  { label: "Risk Assessment", items: [
    { title: "Prediction Studio", url: "/predict", icon: Stethoscope },
    { title: "Prediction History", url: "/history", icon: History },
  ] },
  { label: "Statistical Centre", items: [
    { title: "Statistical Analysis", url: "/statistics", icon: Sigma },
    { title: "Significance Testing", url: "/significance", icon: Scale },
  ] },
  { label: "Research", items: [
    { title: "Dataset Explorer", url: "/dataset", icon: Database },
    { title: "Methodology", url: "/methodology", icon: BookOpen },
    { title: "Experimental Results", url: "/results", icon: Trophy },
    { title: "Limitations", url: "/limitations", icon: AlertTriangle },
  ] },
] as const;
export function findNav(path: string) {
  for (const g of navGroups) for (const i of g.items) if (i.url === path) return { group: g.label, item: i };
  return undefined;
}
