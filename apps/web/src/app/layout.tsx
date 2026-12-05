import "./globals.css";
import AgentGovernanceEnhancer from "./components/AgentGovernanceEnhancer";
import AgentGovernanceEvidenceSections from "./components/AgentGovernanceEvidenceSections";
import AgentGovernanceNavigationSync from "./components/AgentGovernanceNavigationSync";
import ExecutiveDemoRibbon from "./components/ExecutiveDemoRibbon";
import ProductNavigation from "./components/ProductNavigation";
import SessionBanner from "./components/SessionBanner";

export const metadata = {
  title: "ATLAS DataGob · V2 Preview",
  description: "Executive-ready demand governance cockpit for ATLAS DataGob"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div className="v2-shell">
          <ProductNavigation />
          <div className="v2-workspace">
            <SessionBanner />
            {children}
            <details className="v2-pilot-info">
              <summary>Información del piloto</summary>
              <ExecutiveDemoRibbon />
            </details>
          </div>
        </div>
        <AgentGovernanceNavigationSync />
        <AgentGovernanceEnhancer />
        <AgentGovernanceEvidenceSections />
        {/* Preview deliberately omits synthetic-data mutation controls. Existing component remains available in source. */}
      </body>
    </html>
  );
}
