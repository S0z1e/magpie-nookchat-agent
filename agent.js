// NookChat keeps its providers in ~/.nookchat/nookcode.json, under "providers"
// (a map of provider name -> { baseUrl, api, apiKey, model, models[] }), and
// watches that file, so a model picked in magpie applies without a restart.
//
// The provider entry is "magpie": its baseUrl is magpie's gateway, its api is
// OpenAI-compatible (the only shape nookcode needs for the gateway), and its
// key is the one magpie gives this agent.
// The same picture as package.json's magpie.icon: the Agents page draws the
// agent export's own icon, so it is given here too.
const ICON = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221024%22%20height%3D%221024%22%20viewBox%3D%220%200%201024%201024%22%20role%3D%22img%22%20aria-label%3D%22N%22%3E%0A%20%20%3Crect%20width%3D%221024%22%20height%3D%221024%22%20fill%3D%22%23FFFFFF%22%2F%3E%0A%20%20%3Cg%20transform%3D%22translate(128%20131.62264150943395)%20scale(0.4528301886792453%200.4528301886792453)%20translate(-16%20-12)%22%3E%0A%20%20%3Cpath%20class%3D%22nook-teal%22%20fill%3D%22%2309B69C%22%20d%3D%22%0A%20%20%20%20M16%2052%20A40%2040%200%200%201%2056%2012%20H337.132%20A120%20120%200%200%201%20424.992%2050.268%0A%20%20%20%20L958.36%20623.64%20L1120%20988%20L1100%201180%20L940.316%201185.684%20L701.928%20880.072%0A%20%20%20%20L640%20652%20L328%20412%20L120%20368%20L16%20301%20Z%0A%20%20%20%20M16%201468%20L96%201228%20L316%201052%20L392%201092%20V1652%20A40%2040%200%200%201%20352%201692%20H56%20A40%2040%200%200%201%2016%201652%20Z%0A%20%20%20%20M1336%2052%20A40%2040%200%200%201%201376%2012%20H1672%20A40%2040%200%200%201%201712%2052%20V234%20L1612%20456%20L1428%20636%20L1336%20610%20Z%22%2F%3E%0A%20%20%3Cpath%20class%3D%22nook-pink%22%20fill%3D%22%23F72F60%22%20d%3D%22%0A%20%20%20%20M16%20301%20H352.912%20A208%20208%200%200%201%20511.312%20374.192%0A%20%20%20%20L831.54%20750.46%20L701.928%20880.072%20L653.78%20818.344%0A%20%20%20%20Q609.8%20761.96%20528%20724%20L152%20592%20L16%20456%20Z%0A%20%20%20%20M940.316%201185.684%20L1148%20978%20L1500%201248%20L1712%201412%20V1652%20A40%2040%200%200%201%201672%201692%20H1384.08%0A%20%20%20%20A100%20100%200%200%201%201305.228%201653.504%20Z%22%2F%3E%0A%20%20%3Cpath%20class%3D%22nook-orange%22%20fill%3D%22%23FC9705%22%20d%3D%22%0A%20%20%20%20M16%20456%20H269.592%20A208%20208%200%200%201%20433.596%20536.072%0A%20%20%20%20L637.776%20797.832%20L560%20740%20L360%20752%20L16%201011.656%20Z%0A%20%20%20%20M831.54%20750.46%20L958.36%20623.64%20L1240%20926.4%0A%20%20%20%20Q1288%20978%201392%20988%20L1532%20968%20L1712%20817.776%20V1412%20H1496.208%0A%20%20%20%20A220%20220%200%200%201%201328.668%201334.588%20Z%22%2F%3E%0A%20%20%3Cpath%20class%3D%22nook-violet%22%20fill%3D%22%23862DEC%22%20d%3D%22%0A%20%20%20%20M16%201011.656%20A347.656%20347.656%200%200%201%20637.776%20797.832%0A%20%20%20%20L653.78%20818.344%20A146.368%20146.368%200%200%200%20392%20908.368%0A%20%20%20%20V1092%20L16%201468%20Z%0A%20%20%20%20M1336%20610%20L1712%20234%20V817.776%0A%20%20%20%20A242.224%20242.224%200%200%201%201292.424%20982.756%0A%20%20%20%20L1240%20926.4%20C1280%20969.4%201336%20908%201336%20820%20Z%22%2F%3E%0A%20%20%3C%2Fg%3E%0A%3C%2Fsvg%3E%0A";

export const agent = {
  id: "nookchat",
  name: "NookChat",
  icon: ICON,
  config: "~/.nookchat/nookcode.json",
  format: "json",
  // the app's current model, also what the model picker in the row writes
  model: "defaultModel",
  // NookChat launches its own nookcode; these say when it is installed
  bin: "nookcode",
  dir: "~/.nookchat/bin",
  ua: ["nookcode", "NookChat"],
  notice: "",
  library: {
    // MCP servers live in the same file, as nookchat's own "mcpServers" map
    mcp: "~/.nookchat/nookcode.json",
    mcpFormat: "claude",
    skills: "~/.nookchat/skills",
  },
};

const PROVIDER = "magpie";

// nookchat's effort picker only knows low/medium/high (xhigh and max fold into
// high), so map magpie's reasoning levels onto those.
const EFFORT = { low: "low", medium: "medium", med: "medium", high: "high", xhigh: "high", max: "high" };

function modalityList(value) {
  return Array.isArray(value) ? value : null;
}

function inputModalities(m) {
  if (m.modalities && Array.isArray(m.modalities.input)) return m.modalities.input;
  return (
    modalityList(m.inputs) ||
    modalityList(m.InputModalities) ||
    modalityList(m.input_modalities) ||
    modalityList(m.inputModalities) ||
    modalityList(m.modalities) ||
    modalityList(m.input)
  );
}

function hasModality(list, kind) {
  if (!list) return false;
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (typeof item === "string" && (item === kind || item.indexOf(kind + "/") === 0)) return true;
  }
  return false;
}

// nookcode sends video attachments only for models whose input lists "video",
// and accepts only text/image/video there; models without video keep the old list.
function modelInput(m) {
  const list = inputModalities(m);
  if (hasModality(list, "video") || m.video === true) {
    const images = Array.isArray(m.images) ? m.images.length > 0 : Boolean(m.images);
    return images || hasModality(list, "image") ? ["text", "image", "video"] : ["text", "video"];
  }
  return Array.isArray(m.images) ? (m.images.length ? ["text", "image"] : null) : (m.images ? ["text", "image"] : null);
}

function modelEntry(m) {
  const entry = { id: m.id, name: m.name ?? m.id };
  if (m.context) entry.contextWindow = m.context;
  if (m.output) entry.maxTokens = m.output;
  const input = modelInput(m);
  if (input) entry.input = input;
  const efforts = (m.efforts ?? []).map((e) => EFFORT[e]).filter(Boolean);
  if (efforts.length) {
    entry.reasoning = true;
    entry.effort = efforts.includes("medium") ? "medium" : efforts[0];
  }
  return entry;
}

export function connect({ gateway, model, models }) {
  const keys = {
    defaultProvider: PROVIDER,
    [`providers.${PROVIDER}.baseUrl`]: gateway.v1,
    [`providers.${PROVIDER}.api`]: "openai-completions",
    [`providers.${PROVIDER}.apiKey`]: gateway.key,
  };
  if (model) keys[`providers.${PROVIDER}.model`] = model.id;
  const list = (models ?? []).map(modelEntry);
  if (list.length) keys[`providers.${PROVIDER}.models`] = list;
  return keys;
}
