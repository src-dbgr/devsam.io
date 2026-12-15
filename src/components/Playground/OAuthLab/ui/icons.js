import { createElement } from "react";

// Explicit imports keep the bundle small (a namespace import would pull in every icon).
import {
  User, Skull, Globe, Code, Server, Cog, Terminal, Smartphone, GitBranch, Fingerprint,
  KeyRound, Database, Network, Circle,
} from "lucide-react";

const ICONS = { User, Skull, Globe, Code, Server, Cog, Terminal, Smartphone, GitBranch, Fingerprint, KeyRound, Database, Network };

export function PartyIcon({ name, ...props }) {
  return createElement(ICONS[name] || Circle, props);
}
