import { z } from 'zod/mini';
import { defineConfigNamespace, fieldInfo } from './config.ts';
import type { PermissionDefinition } from './rbac.ts';
import { defineKeybind } from './keybinds.ts';
import { defineRpc } from './rpc.ts';

/** `openv-player`: the character select scene, then appearance, needs, medical and more (docs/reference/player.md). */

const metres = (title: string) => z.number().check(fieldInfo({ title, unit: 'metres' }));
const degrees = (title: string) => z.number().check(fieldInfo({ title, unit: 'degrees' }));

const position = z.object({ x: metres('East–west'), y: metres('North–south'), z: metres('Height') });

const camera = z.object({
  x: metres('East–west'),
  y: metres('North–south'),
  z: metres('Height'),
  rotX: degrees('Tilt'),
  rotY: degrees('Roll'),
  rotZ: degrees('Facing'),
  fov: z
    .number()
    .check(z.minimum(10), z.maximum(120), fieldInfo({ title: 'Zoom (field of view)', unit: 'degrees' })),
});

const animName = z.string().check(z.regex(/^[A-Za-z0-9_@.-]{1,96}$/));

/** What a ped does at its place: a scenario, or an animation (dictionary and clip). */
const action = {
  scenario: z.optional(animName.check(fieldInfo({ title: 'Scenario' }))),
  dict: z.optional(animName.check(fieldInfo({ title: 'Animation dictionary' }))),
  clip: z.optional(animName.check(fieldInfo({ title: 'Animation clip' }))),
};

const pose = z.object({
  x: metres('East–west'),
  y: metres('North–south'),
  z: metres('Height'),
  heading: degrees('Facing'),
  ...action,
});
export type ScenePose = z.output<typeof pose>;

const ms = (title: string, max: number) =>
  z.int().check(z.minimum(0), z.maximum(max), fieldInfo({ title: `${title} (milliseconds)` }));
const pixels = (title: string) =>
  z.int().check(z.minimum(64), z.maximum(4096), fieldInfo({ title: `${title} (pixels)` }));

/** The spawn screen drawn onto a world object near the waiting spot (Sandbox: the bus stop poster). */
const screenSchema = z.object({
  model: animName.check(
    fieldInfo({ title: 'Object model', description: 'The nearest one within 30 m is used.' }),
  ),
  texture: animName.check(fieldInfo({ title: 'Texture replaced' })),
  width: pixels('Page width'),
  height: pixels('Page height'),
  left: metres('Page left edge, across the object'),
  right: metres('Page right edge, across the object'),
  top: metres('Page top edge, above the object’s base'),
  bottom: metres('Page bottom edge, above the object’s base'),
  curve: z.number().check(
    z.minimum(0),
    z.maximum(2),
    fieldInfo({
      title: 'Height correction',
      description: 'Sandbox’s 0.27 lines the cursor up on its bus stop.',
    }),
  ),
  speed: z
    .number()
    .check(
      z.minimum(1),
      z.maximum(100),
      fieldInfo({ title: 'Bus speed for travel times (metres per second)' }),
    ),
});
export type SceneScreen = z.output<typeof screenSchema>;

export const selectSceneSchema = z.object({
  label: z.string().check(z.minLength(1), z.maxLength(64), fieldInfo({ title: 'Name' })),
  enabled: z
    .boolean()
    .check(fieldInfo({ title: 'Used', description: 'One enabled scene is picked at random.' })),
  intro: camera.check(
    fieldInfo({ title: 'Opening view', description: 'Blurred, high over the city (Sandbox: the sign).' }),
  ),
  introMs: ms('Time on the opening view; any key skips it', 60_000),
  introStandAt: position.check(fieldInfo({ title: 'Hidden player on the opening view' })),
  standAt: position.check(
    fieldInfo({ title: 'Hidden player in the scene', description: 'Keeps the scene streamed in.' }),
  ),
  cameras: z
    .array(camera)
    .check(
      z.minLength(1),
      z.maxLength(8),
      fieldInfo({ title: 'Camera views', description: 'The camera drifts between these in turn.' }),
    ),
  moveMs: ms('Time to move between views', 60_000),
  pauseMs: ms('Pause at each view', 60_000),
  departure: pose.check(
    fieldInfo({ title: 'Where the chosen character waits', description: 'Sandbox: the bus stop.' }),
  ),
  departureCamera: camera.check(fieldInfo({ title: 'Camera on the chosen character' })),
  departureStandAt: position.check(fieldInfo({ title: 'Hidden player while choosing a spawn' })),
  departureFadeMs: ms('Fade to and from the waiting spot', 10_000),
  screen: z.optional(screenSchema.check(fieldInfo({ title: 'Spawn screen in the world' }))),
});
export type SelectScene = z.output<typeof selectSceneSchema>;

const placed = (title: string) => z.number().check(fieldInfo({ title, unit: 'metres', inWorld: true }));

/** One place a character's ped stands in a scene; a scene uses its places in `order`. */
export const selectSpotSchema = z.object({
  scene: z
    .string()
    .check(
      z.regex(/^[a-z0-9][a-z0-9_-]{0,63}$/),
      fieldInfo({ title: 'Scene', description: 'The id of the select scene this place belongs to.' }),
    ),
  order: z
    .int()
    .check(
      z.minimum(1),
      z.maximum(99),
      fieldInfo({ title: 'Order', description: 'Characters fill the places from the lowest number up.' }),
    ),
  x: placed('Position east–west'),
  y: placed('Position north–south'),
  z: placed('Height'),
  heading: z.number().check(fieldInfo({ title: 'Facing', unit: 'degrees', inWorld: true })),
  ...action,
});
export type SelectSpot = z.output<typeof selectSpotSchema>;

/** At most this many places are used per scene. */
export const MAX_SCENE_SPOTS = 8;

const intro = { x: 529.6876, y: 1054.5444, z: 323.5238, rotX: 1.2886, rotY: 0, rotZ: -67.3757, fov: 41 };
const introStandAt = { x: 641.315, y: 1072.067, z: 272.606 };
const departure = { x: -177.349, y: -819.763, z: 31.061, heading: 244.26, scenario: 'WORLD_HUMAN_LEANING' };
const departureCamera = {
  x: -172.8048,
  y: -816.6551,
  z: 31.7769,
  rotX: -4.6,
  rotY: 0,
  rotZ: 130.9428,
  fov: 45,
};
const departureStandAt = { x: -172.8048, y: -816.6551, z: 31.7769 };
const timing = { introMs: 6000, moveMs: 8000, pauseMs: 2000, departureFadeMs: 1000 };
/** Sandbox's bus stop poster (`sandbox-tickets/client/main.lua`): the page, where it sits on the prop, and its cursor fix. */
const screen = {
  model: 'prop_busstop_04',
  texture: 'prop_busstop_poster_03',
  width: 1024,
  height: 1500,
  left: -0.6,
  right: 0.75,
  top: 2.65,
  bottom: -0.1,
  curve: 0.27,
  speed: 16.67,
};

/** Seed defaults: Sandbox's three scenes (`sandbox-characters/client/nui.lua`); owners publish their own. */
export const SELECT_SCENE_DEFAULTS: Readonly<Record<string, SelectScene>> = {
  lodge: {
    label: 'Lodge',
    enabled: true,
    intro,
    introStandAt,
    standAt: { x: 1392.4027, y: 1129.4554, z: 116.0338 },
    cameras: [
      { x: 1392.4027, y: 1129.4554, z: 116.0338, rotX: -23, rotY: 0, rotZ: -49.9, fov: 48 },
      { x: 1398.5, y: 1135.2, z: 115.5, rotX: -15, rotY: 0, rotZ: -120, fov: 45 },
      { x: 1401.7318, y: 1129.4446, z: 115.1335, rotX: -8, rotY: 0, rotZ: 51.6214, fov: 64 },
      { x: 1394.3529, y: 1133.446, z: 114.1335, rotX: 0, rotY: 0, rotZ: -101.3782, fov: 71 },
    ],
    ...timing,
    departure,
    departureCamera,
    departureStandAt,
    screen,
  },
  rooftop: {
    label: 'Rooftop',
    enabled: true,
    intro,
    introStandAt,
    standAt: { x: -30.2583, y: -1011.8561, z: 84.6835 },
    cameras: [
      { x: -30.2583, y: -1011.8561, z: 84.6835, rotX: -5.6, rotY: 1.07, rotZ: -20.4, fov: 29 },
      { x: -26.4539, y: -1009.6926, z: 85.7588, rotX: -13.8248, rotY: 0, rotZ: -6.9972, fov: 38 },
      { x: -16.634, y: -998.6941, z: 85.5587, rotX: -17.7248, rotY: 0, rotZ: 125.1029, fov: 55 },
      { x: -14.149, y: -1010.9688, z: 87.5587, rotX: -19.7247, rotY: 0, rotZ: 29.902, fov: 44 },
    ],
    ...timing,
    departure,
    departureCamera,
    departureStandAt,
    screen,
  },
  casino: {
    label: 'Casino',
    enabled: true,
    intro,
    introStandAt,
    standAt: { x: -250.4029, y: -906.7457, z: 32.8142 },
    cameras: [
      { x: -251.9747, y: -908.0047, z: 33.1141, rotX: -2, rotY: 0, rotZ: -179, fov: 59 },
      { x: -251.1064, y: -908.6879, z: 32.914, rotX: -5.7, rotY: 0, rotZ: 152.317, fov: 50 },
      { x: -252.4185, y: -911.1793, z: 33.314, rotX: -6.7, rotY: 0, rotZ: -117.6826, fov: 47 },
      { x: -243.1386, y: -914.7584, z: 32.814, rotX: 3.7001, rotY: 0, rotZ: 49.217, fov: 42 },
    ],
    ...timing,
    departure,
    departureCamera,
    departureStandAt,
    screen,
  },
};

/** Seed defaults: Sandbox's places in each scene, in order. */
const SANDBOX_SPOTS: Record<string, ScenePose[]> = {
  lodge: [
    {
      x: 1397.4043,
      y: 1131.613,
      z: 114.3339,
      heading: 65.4265,
      dict: 'anim_heist@arcade_combined@',
      clip: 'switch@_michael@_on_sofa_base_jimmy',
    },
    {
      x: 1396.1748,
      y: 1133.7847,
      z: 113.8838,
      heading: 178.3194,
      dict: 'switch@michael@on_clubchair',
      clip: 'switch_on_clubchair_base',
    },
    { x: 1400.6506, y: 1132.4086, z: 114.3339, heading: 144.0593, scenario: 'WORLD_HUMAN_GOLF_PLAYER' },
    { x: 1397.8187, y: 1132.6411, z: 113.9649, heading: 98.06, dict: 'rcmminute2', clip: 'sit' },
    {
      x: 1395.6345,
      y: 1130.3307,
      z: 114.4239,
      heading: -88.5472,
      dict: 'savecouch@',
      clip: 't_sleep_loop_couch',
    },
  ],
  rooftop: [
    {
      x: -27.396,
      y: -1001.086,
      z: 83.3836,
      heading: 179.0807,
      dict: 'amb@prop_human_bum_shopping_cart@male@idle_a',
      clip: 'idle_c',
    },
    {
      x: -25.1254,
      y: -999.3426,
      z: 83.3836,
      heading: -80.0565,
      dict: 'anim@amb@casino@brawl@fights@bar_throw@',
      clip: 'victim_bar_fight_loop',
    },
    {
      x: -24.2917,
      y: -999.3538,
      z: 83.3835,
      heading: 76.5531,
      dict: 'anim@amb@casino@brawl@fights@bar_throw@',
      clip: 'miscreant_bar_fight_loop',
    },
    {
      x: -23.1025,
      y: -1001.806,
      z: 83.3805,
      heading: 45.5437,
      scenario: 'WORLD_HUMAN_MOBILE_FILM_SHOCKING',
    },
    {
      x: -27.9899,
      y: -997.5237,
      z: 83.3836,
      heading: -177.091,
      dict: 'amb@world_human_leaning@female@wall@back@holding_elbow@idle_a',
      clip: 'idle_c',
    },
  ],
  casino: [
    {
      x: -250.6739,
      y: -912.7651,
      z: 32.6578,
      heading: 22.6818,
      dict: 'mini@strip_club@drink@idle_a',
      clip: 'idle_a_bartender',
    },
    {
      x: -251.9561,
      y: -911.9874,
      z: 32.4123,
      heading: -133.675,
      dict: 'amb@prop_human_seat_bar@female@elbows_on_bar@idle_a',
      clip: 'idle_b',
    },
    {
      x: -249.996,
      y: -911.1544,
      z: 32.4537,
      heading: -150.0296,
      dict: 'amb@prop_human_seat_bar@male@elbows_on_bar@react_cowering',
      clip: 'idle_right',
    },
    {
      x: -250.724,
      y: -911.433,
      z: 32.5695,
      heading: -86.1742,
      dict: 'anim@amb@casino@brawl@fights@argue@',
      clip: 'arguement_loop_mp_m_brawler_01',
    },
    {
      x: -254.0866,
      y: -912.9749,
      z: 32.3142,
      heading: 73.5123,
      dict: 'move_m@drunk@verydrunk_idles@',
      clip: 'fidget_06',
    },
  ],
};

/** Keys `<scene>-<order>`, e.g. `lodge-1`. */
export const SELECT_SPOT_DEFAULTS: Readonly<Record<string, SelectSpot>> = Object.fromEntries(
  Object.entries(SANDBOX_SPOTS).flatMap(([scene, poses]) =>
    poses.map((p, i) => [`${scene}-${i + 1}`, { scene, order: i + 1, ...p }]),
  ),
);

/** Sandbox's HUD tools (`sandbox-hud`): state ids over players on U, the middle mouse zoom and `/uir`. */
export const hudToolsSchema = z.object({
  idsRange: z
    .number()
    .check(
      z.minimum(1),
      z.maximum(100),
      fieldInfo({ title: 'State ids: how far away players show', unit: 'metres' }),
    ),
  idsShowMs: ms('State ids: how long they show', 60_000).check(z.minimum(500)),
  idsCooldownMs: ms('State ids: wait before they can be shown again', 600_000),
  zoomFov: z
    .number()
    .check(
      z.minimum(5),
      z.maximum(60),
      fieldInfo({ title: 'Zoom: field of view while held', unit: 'degrees' }),
    ),
  resetCooldownMs: ms('/uir: wait between resets', 3_600_000),
});
export type HudTools = z.output<typeof hudToolsSchema>;

/** The one record in `player.hudTools`. */
export const HUD_TOOLS_KEY = 'default';

/** Seed defaults: Sandbox's 25 m, 6 s, 10 s, FOV 20 and 5 minutes. */
export const HUD_TOOLS_DEFAULTS: Readonly<Record<string, HudTools>> = {
  [HUD_TOOLS_KEY]: {
    idsRange: 25,
    idsShowMs: 6000,
    idsCooldownMs: 10_000,
    zoomFov: 20,
    resetCooldownMs: 300_000,
  },
};

export const PLAYER_PERMISSIONS = {
  scenesPublish: {
    node: 'world.player.scenes.publish',
    label: 'Edit character select scenes',
    description: 'Change where characters stand, the camera views and the waiting spot on character select.',
    riskTier: 'elevated',
  },
  hudToolsPublish: {
    node: 'world.player.hudTools.publish',
    label: 'Edit HUD tools',
    description:
      'Change how far and how long state ids show, the zoom, and how often players may reset their screens.',
    riskTier: 'low',
  },
} as const satisfies Record<string, PermissionDefinition>;

export const PLAYER_CONFIG = {
  /** One record per scene; the key is the scene id. */
  selectScenes: defineConfigNamespace('player.selectScenes', {
    owner: 'openv-player',
    info: {
      group: 'Characters',
      label: 'Select scenes',
      description:
        'Where characters stand on character select, the camera views, and where the chosen one waits.',
    },
    schema: selectSceneSchema,
    schemaVersion: 1,
    permission: PLAYER_PERMISSIONS.scenesPublish,
    defaults: SELECT_SCENE_DEFAULTS,
  }),
  /** One record per place a ped stands; placed in the world with the Control Plane's point builder. */
  selectSpots: defineConfigNamespace('player.selectSpots', {
    owner: 'openv-player',
    info: {
      group: 'Characters',
      label: 'Select scene places',
      description:
        'Where each character stands in a select scene and what they do there. Add or remove places freely.',
    },
    schema: selectSpotSchema,
    schemaVersion: 1,
    permission: PLAYER_PERMISSIONS.scenesPublish,
    defaults: SELECT_SPOT_DEFAULTS,
  }),
  /** One record, `HUD_TOOLS_KEY`. */
  hudTools: defineConfigNamespace('player.hudTools', {
    owner: 'openv-player',
    info: {
      group: 'HUD',
      label: 'HUD tools',
      description: 'State ids over nearby players, the camera zoom, and the /uir screen reset.',
    },
    schema: hudToolsSchema,
    schemaVersion: 1,
    permission: PLAYER_PERMISSIONS.hudToolsPublish,
    defaults: HUD_TOOLS_DEFAULTS,
  }),
} as const;

/** Sandbox's ids are on `ids_toggle` (U); its zoom bind `_zoom` is renamed, as ids start with a letter. */
export const PLAYER_KEYBINDS = {
  ids: defineKeybind('ids_toggle', { key: 'u', pad: 'keyboard', description: 'HUD: show state ids' }),
  zoom: defineKeybind('camera_zoom', {
    key: 'mouse_middle',
    pad: 'mouse_button',
    description: 'Camera: zoom while held',
  }),
} as const;

export const PLAYER_COMMANDS = {
  /** Chat or F8: `uir` resets every screen (Sandbox's `/uir`), at most once per `resetCooldownMs`. */
  uir: 'uir',
} as const;

export const PLAYER_RPCS = {
  /** Client → server: the published HUD tools record. */
  hudTools: defineRpc('player:hudTools', {
    input: z.optional(z.null()),
    output: hudToolsSchema,
    rateLimit: { perSecond: 1, burst: 3 },
  }),
  /** Client → server: may this player reset their screens now? The server keeps the cooldown (Sandbox's). */
  uiReset: defineRpc('player:uiReset', {
    input: z.optional(z.null()),
    output: z.union([
      z.object({ ok: z.literal(true) }),
      z.object({ ok: z.literal(false), reason: z.enum(['cooldown']), leftMs: z.int() }),
    ]),
    rateLimit: { perSecond: 1, burst: 2 },
  }),
  /** Client → server: the scene to show on character select (one enabled scene, picked by the server) and its places in order. */
  selectScene: defineRpc('player:selectScene', {
    input: z.optional(z.null()),
    output: z.union([
      z.object({
        ok: z.literal(true),
        value: z.object({ id: z.string(), scene: selectSceneSchema, spots: z.array(selectSpotSchema) }),
      }),
      z.object({ ok: z.literal(false), reason: z.enum(['no_scene']) }),
    ]),
    rateLimit: { perSecond: 2, burst: 4 },
  }),
} as const;
