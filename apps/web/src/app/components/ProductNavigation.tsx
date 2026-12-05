"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./ProductNavigation.module.css";

type WebSession = {
  mode: string;
  user: string;
  roles: string[];
  authenticated: boolean;
  source: string;
};

type SessionResponse = {
  session: WebSession;
};

type NavigationItem = {
  href: string;
  label: string;
  description: string;
  requiredRoles?: string[];
  strictRoles?: boolean;
  hiddenWhenRestricted?: boolean;
  guardrail?: string;
};

const navigationItems: NavigationItem[] = [
  { href: "/?view=demands", label: "Demandas", description: "Bandeja y detalle" },
  { href: "/?view=committee", label: "Evaluación y scoring", description: "Validación operativa", requiredRoles: ["committee_member","data_architect","platform_admin"] },
  { href: "/agent-governance", label: "Gobierno de IA", description: "AgentOps y trazabilidad" },
  {
    href: "/intake",
    label: "Intake conversacional",
    description: "Gemini ADK guía y estructura el Caso de Negocio",
    requiredRoles: ["data_owner", "data_steward", "data_architect", "platform_admin"],
    guardrail: "Requiere rol de negocio, stewardship o arquitectura para registrar demanda"
  },
  {
    href: "/",
    label: "Panel principal",
    description: "Backlog, scoring y vista ejecutiva"
  },
  {
    href: "/committee",
    label: "Comité operativo",
    description: "Decisión final, justificación y trazabilidad",
    requiredRoles: ["committee_member", "data_architect", "platform_admin"],
    guardrail: "Requiere rol de comité o arquitectura para decidir"
  },
  {
    href: "/governance-catalog",
    label: "Políticas y arquitectura",
    description: "Mantener políticas, arquitecturas y trazabilidad del catálogo",
    requiredRoles: ["committee_member"],
    strictRoles: true,
    hiddenWhenRestricted: true,
    guardrail: "Uso exclusivo del Comité Operativo"
  },
  {
    href: "/sponsor-review",
    label: "Revisión ejecutiva",
    description: "Paquete ejecutivo imprimible y evidencia de decisión",
    requiredRoles: ["executive", "committee_member", "data_architect", "platform_admin"],
    guardrail: "Requiere rol ejecutivo, comité o arquitectura para revisar paquetes"
  },
  {
    href: "/sponsor-followup",
    label: "Seguimiento",
    description: "SLA, vencimientos y cola ejecutiva de seguimiento",
    requiredRoles: ["executive", "committee_member", "data_architect", "platform_admin"],
    guardrail: "Requiere rol ejecutivo, comité o arquitectura para ver seguimiento sponsor"
  }
];

function hasAccess(roles: string[], item: NavigationItem) {
  if (!item.requiredRoles?.length) return true;
  if (item.strictRoles) return item.requiredRoles.some((role) => roles.includes(role));
  return roles.includes("platform_admin") || item.requiredRoles.some((role) => roles.includes(role));
}

function roleLabel(roles: string[]) {
  if (!roles.length) return "Sin rol";
  if (roles.includes("committee_member")) return "Comité";
  if (roles.includes("platform_admin")) return "Admin";
  if (roles.includes("data_architect")) return "Arquitectura";
  if (roles.includes("executive")) return "Ejecutivo";
  if (roles.includes("data_steward")) return "Steward";
  if (roles.includes("data_owner")) return "Owner";
  return roles[0].replaceAll("_", " ");
}

export default function ProductNavigation() {
  const pathname = usePathname();
  const [currentUrl, setCurrentUrl] = useState("");
  useEffect(()=>{const sync=()=>setCurrentUrl(window.location.pathname+window.location.search);sync();window.addEventListener("popstate",sync);return ()=>window.removeEventListener("popstate",sync);},[pathname]);
  const [session, setSession] = useState<WebSession | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadSession() {
      try {
        const response = await fetch("/api/session", { cache: "no-store" });
        if (!response.ok) return;
        const payload = (await response.json()) as SessionResponse;
        if (mounted) setSession(payload.session);
      } catch {
        if (mounted) setSession(null);
      }
    }
    void loadSession();
    return () => {
      mounted = false;
    };
  }, []);

  const roles = useMemo(() => session?.roles ?? [], [session]);
  const currentRoleLabel = roleLabel(roles);



  return (
    <nav className={styles.shell} aria-label="ATLAS product navigation">
      <div className={styles.brandBlock}>
        <span className={styles.eyebrow}>ATLAS DataGob · V2</span>
        <strong>Gestión de demandas</strong>
        <small className={styles.sessionHint}>
          {session ? `${currentRoleLabel} · ${session.user}` : "Sesión cargando"}
        </small>
      </div>
      <div className={styles.links}>
        {[...navigationItems].sort((a, b) => Number(b.href === "/") - Number(a.href === "/")).map((item) => {
          const allowed = hasAccess(roles, item);
          // Show restricted capabilities as locked, without access to data or actions.
          return (
            <a
              key={item.href}
              href={allowed ? item.href : undefined}
              aria-disabled={!allowed}
              title={allowed ? item.description : item.guardrail ?? "Acceso restringido"}
              className={`${styles.link} ${allowed ? styles.allowed : styles.restricted} ${(currentUrl || pathname) === item.href ? styles.active : ""}`}
              aria-current={(currentUrl || pathname) === item.href ? "page" : undefined}
              aria-label={allowed ? item.label : `${item.label}. ${item.guardrail}`}
            >
              <span>{item.href === "/intake" ? "Nueva demanda" : item.label}</span>
              
              {item.requiredRoles?.length ? (
                !allowed ? <em className={styles.accessWarn}>Restringido</em> : null
              ) : null}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
