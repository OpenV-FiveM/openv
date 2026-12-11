import { z } from 'zod/mini';
import { defineKeybind } from './keybinds.ts';
import type { PermissionDefinition } from './rbac.ts';
import { defineRpc } from './rpc.ts';
import { defineView } from './ui.ts';

/**
 * openv-control-plane (docs/03 Part B, docs/reference/control-plane.md): the staff panel over config records and the
 * kernel's operator tools. Every section is hidden unless the viewer holds its node; the server re-checks every call.
 */
export const CONTROL_PLANE_RESOURCE = 'openv-control-plane';

export const CONTROL_PLANE_PERMISSIONS = {
  doctorRead: {
    node: 'system.diagnostics.doctor.read',
    description: 'See the Doctor section of the Control Plane (the doctor checks).',
    riskTier: 'low',
  },
} as const satisfies Record<string, PermissionDefinition>;

/** Sections in nav order, each with the node that shows it. */
export const CONTROL_PLANE_SECTIONS = {
  doctor: { label: 'Doctor', node: CONTROL_PLANE_PERMISSIONS.doctorRead.node },
} as const;
export type ControlPlaneSection = keyof typeof CONTROL_PLANE_SECTIONS;
const SECTION_IDS = Object.keys(CONTROL_PLANE_SECTIONS) as [ControlPlaneSection, ...ControlPlaneSection[]];

const doctorStatus = z.enum(['PASS', 'WARN', 'FAIL']);
export const doctorReportSchema = z.object({
  generatedAt: z.number(),
  status: doctorStatus,
  checks: z.array(
    z.object({
      id: z.string(),
      area: z.string(),
      status: doctorStatus,
      message: z.string(),
      fix: z.optional(z.string()),
    }),
  ),
});

export const CONTROL_PLANE_RPCS = {
  /** The sections this player may see (empty: no access) and who they are. */
  sections: defineRpc('controlPlane:sections', {
    input: z.optional(z.null()),
    output: z.object({ sections: z.array(z.enum(SECTION_IDS)), viewer: z.string() }),
    rateLimit: { perSecond: 2, burst: 4 },
  }),
  /** Runs the doctor checks. */
  doctor: defineRpc('controlPlane:doctor', {
    input: z.optional(z.null()),
    output: doctorReportSchema,
    permission: CONTROL_PLANE_PERMISSIONS.doctorRead.node,
    rateLimit: { perSecond: 1, burst: 2 },
  }),
} as const;

/** Sandbox's `admin_menu` bind (Home). */
export const CONTROL_PLANE_KEYBINDS = {
  open: defineKeybind('admin_menu', {
    key: 'home',
    pad: 'keyboard',
    description: 'Staff: open the Control Plane',
  }),
} as const;

export const CONTROL_PLANE_VIEWS = {
  panel: defineView('controlPlane:panel', {
    owner: CONTROL_PLANE_RESOURCE,
    focus: 'cursor+keyboard',
    keepGameInput: false,
    layer: 'panel',
    closable: true,
  }),
} as const;
