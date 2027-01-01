import { useId } from "react";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import {
  BUDDY_ACCENT_COLORS,
  BUDDY_BODY_COLORS,
  BUDDY_MOOD_META,
  type BuddyConfig,
  type BuddyIdleMicroId,
  type BuddyMoodId,
  type BuddyReactionId,
} from "@/types/buddy";
import type { BuddyAIState } from "@/types/assistant";

const BLOB_PATH =
  "M46 186 C36 150, 44 102, 58 76 C68 56, 82 48, 100 48 C118 48, 132 56, 142 76 C156 102, 164 150, 154 186 C140 202, 60 202, 46 186 Z";

type Props = {
  config: BuddyConfig;
  mood: BuddyMoodId;
  reaction?: BuddyReactionId;
  idleMicro?: BuddyIdleMicroId;
  aiState?: BuddyAIState;
  talking?: boolean;
  size?: number;
  tight?: boolean;
};

export function NataBuddyAvatar({
  config,
  mood,
  reaction = null,
  idleMicro = null,
  aiState = null,
  size = 64,
  tight = false,
}: Props) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  const moodMeta = BUDDY_MOOD_META[mood] ?? BUDDY_MOOD_META.idle;
  const bc =
    BUDDY_BODY_COLORS.find((c) => c.id === config.bodyColor) ??
    BUDDY_BODY_COLORS[0];
  const ac =
    BUDDY_ACCENT_COLORS.find((c) => c.id === config.accentColor) ??
    BUDDY_ACCENT_COLORS[0];

  const coversTop = ["beanie", "cap", "bucket"].includes(config.hat);

  const bodyGrad = `rnb-body-${uid}`;
  const outfitGrad = `rnb-outfit-${uid}`;
  const hairGrad = `rnb-hair-${uid}`;
  const hatGrad = `rnb-hat-${uid}`;
  const crownGrad = `rnb-crown-${uid}`;
  const blushL = `rnb-blushL-${uid}`;
  const blushR = `rnb-blushR-${uid}`;
  const bodyClip = `rnb-clip-${uid}`;

  const displayMood:
    | BuddyMoodId
    | "confused"
    | "annoyed"
    | "angry" =
    reaction === "income" || reaction === "tickle"
      ? "happy"
      : reaction === "transfer"
        ? "balanced"
        : reaction === "expense"
          ? "alert"
          : reaction === "confused"
            ? "confused"
            : reaction === "annoyed"
              ? "annoyed"
              : reaction === "angry"
                ? "angry"
                : mood;

  const isWink = !reaction && idleMicro === "wink" && displayMood !== "happy";
  const isSparkleEyes = !reaction && idleMicro === "sparkle-eyes";
  const isYawn = !reaction && idleMicro === "yawn";
  const isDance = !reaction && idleMicro === "dance";
  const isSigh = !reaction && idleMicro === "sigh";
  const isExpenseShock = reaction === "expense";

  let armFill = `url(#${bodyGrad})`;
  if (["hoodie", "sweater", "cardigan", "dress"].includes(config.outfit)) {
    armFill = `url(#${outfitGrad})`;
  } else if (config.outfit === "vest") {
    armFill = "#f6f8f7";
  }

  const clipFrontHair = ["bangs", "pigtails", "ponytail", "bun", "bob"].includes(
    config.hair,
  );

  return (
    <Svg
      width={size}
      height={size}
      viewBox={tight ? "10 10 180 180" : "0 0 200 200"}
    >
      <Defs>
        <RadialGradient id={bodyGrad} cx="38%" cy="30%" r="72%">
          <Stop offset="0%" stopColor={bc.light} />
          <Stop offset="58%" stopColor={bc.mid} />
          <Stop offset="100%" stopColor={bc.dark} />
        </RadialGradient>
        <LinearGradient id={outfitGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={ac.light} />
          <Stop offset="52%" stopColor={ac.main} />
          <Stop offset="100%" stopColor={ac.dark} />
        </LinearGradient>
        <RadialGradient id={hairGrad} cx="35%" cy="25%" r="75%">
          <Stop offset="0%" stopColor={ac.hairLight} />
          <Stop offset="100%" stopColor={ac.hair} />
        </RadialGradient>
        <LinearGradient id={hatGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={ac.light} />
          <Stop offset="55%" stopColor={ac.main} />
          <Stop offset="100%" stopColor={ac.dark} />
        </LinearGradient>
        <LinearGradient id={crownGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#fef08a" />
          <Stop offset="60%" stopColor="#f59e0b" />
          <Stop offset="100%" stopColor="#d97706" />
        </LinearGradient>
        <RadialGradient id={blushL}>
          <Stop offset="0%" stopColor={bc.cheek} stopOpacity="0.68" />
          <Stop offset="100%" stopColor={bc.cheek} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id={blushR}>
          <Stop offset="0%" stopColor={bc.cheek} stopOpacity="0.68" />
          <Stop offset="100%" stopColor={bc.cheek} stopOpacity="0" />
        </RadialGradient>
        <ClipPath id={bodyClip}>
          <Path d={BLOB_PATH} />
        </ClipPath>
      </Defs>

      <Ellipse cx="100" cy="193" rx="54" ry="10" fill="#000" opacity="0.22" />

      {/* Back hair */}
      {config.hair === "fluffy" && (
        <G fill={`url(#${hairGrad})`}>
          <Circle cx="64" cy="68" r="18" />
          <Circle cx="84" cy="52" r="20" />
          <Circle cx="116" cy="52" r="20" />
          <Circle cx="136" cy="68" r="18" />
          <Circle cx="100" cy="48" r="22" />
        </G>
      )}
      {config.hair === "afro" && (
        <G fill={`url(#${hairGrad})`}>
          <Circle cx="52" cy="84" r="22" />
          <Circle cx="148" cy="84" r="22" />
          <Circle cx="60" cy="58" r="24" />
          <Circle cx="140" cy="58" r="24" />
          <Circle cx="86" cy="46" r="25" />
          <Circle cx="114" cy="46" r="25" />
          <Circle cx="100" cy="42" r="26" />
        </G>
      )}
      {config.hair === "pigtails" && (
        <G>
          <Ellipse
            cx="45"
            cy="96"
            rx="17"
            ry="26"
            fill={`url(#${hairGrad})`}
            rotation={20}
            origin="45, 96"
          />
          <Ellipse
            cx="155"
            cy="96"
            rx="17"
            ry="26"
            fill={`url(#${hairGrad})`}
            rotation={-20}
            origin="155, 96"
          />
          <Circle cx="56" cy="79" r="6.5" fill={ac.main} />
          <Circle cx="144" cy="79" r="6.5" fill={ac.main} />
          <Circle cx="54" cy="77" r="2.2" fill="#fff" opacity="0.7" />
          <Circle cx="142" cy="77" r="2.2" fill="#fff" opacity="0.7" />
        </G>
      )}
      {config.hair === "ponytail" && !coversTop && (
        <G>
          <Path
            d="M126 62 C156 56, 174 82, 166 116 C162 128, 150 132, 146 122 C152 104, 148 80, 128 74 Z"
            fill={`url(#${hairGrad})`}
          />
          <Ellipse
            cx="130"
            cy="67"
            rx="8"
            ry="6"
            fill={ac.main}
            rotation={-22}
            origin="130, 67"
          />
        </G>
      )}
      {config.hair === "bun" && !coversTop && (
        <G>
          <Circle cx="100" cy="35" r="18.5" fill={`url(#${hairGrad})`} />
          <Path
            d="M82 48 Q100 55 118 48"
            stroke={ac.main}
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
          />
        </G>
      )}
      {config.hair === "bob" && (
        <Path
          d="M43 114 C39 72, 65 44, 100 44 C135 44, 161 72, 157 114 C157 132, 150 143, 140 145 C132 146, 130 135, 134 128 L66 128 C70 135, 68 146, 60 145 C50 143, 43 132, 43 114 Z"
          fill={`url(#${hairGrad})`}
        />
      )}

      {/* Arms with matching outfit sleeves */}
      <Ellipse
        cx="44"
        cy="146"
        rx="11"
        ry="18"
        fill={armFill}
        rotation={18}
        origin="44, 146"
      />
      <Ellipse
        cx="156"
        cy="146"
        rx="11"
        ry="18"
        fill={armFill}
        rotation={-18}
        origin="156, 146"
      />

      {/* Squishy body */}
      <Path d={BLOB_PATH} fill={`url(#${bodyGrad})`} />
      <Ellipse
        cx="86"
        cy="69"
        rx="18"
        ry="8"
        fill="#fff"
        opacity="0.28"
        rotation={-12}
        origin="86, 69"
      />
      <Circle cx="72" cy="79" r="3" fill="#fff" opacity="0.22" />
      <Path
        d="M58 176 C76 191, 124 191, 142 176"
        stroke={bc.rim}
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.3"
        fill="none"
      />

      {/* Cheeks */}
      <Ellipse cx="70" cy="108" rx="12" ry="7.5" fill={`url(#${blushL})`} />
      <Ellipse cx="130" cy="108" rx="12" ry="7.5" fill={`url(#${blushR})`} />

      {/* Outfits */}
      {config.outfit === "hoodie" && (
        <G clipPath={`url(#${bodyClip})`}>
          <Path
            d="M24 134 C56 150, 144 150, 176 134 L176 208 L24 208 Z"
            fill={`url(#${outfitGrad})`}
          />
          <Path
            d="M44 137 C68 156, 132 156, 156 137 C134 162, 66 162, 44 137 Z"
            fill={ac.dark}
            opacity="0.42"
          />
          <Path
            d="M90 152 L88 175"
            stroke="#fff"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.94"
          />
          <Path
            d="M110 152 L112 175"
            stroke="#fff"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.94"
          />
          <Circle cx="88" cy="176" r="3.2" fill="#fff" />
          <Circle cx="112" cy="176" r="3.2" fill="#fff" />
          <Path
            d="M68 194 L73 177 Q100 183 127 177 L132 194 Q100 201 68 194 Z"
            fill={ac.dark}
            opacity="0.22"
          />
        </G>
      )}
      {config.outfit === "scarf" && (
        <G>
          <Path
            d="M115 152 L134 148 L142 184 C136 189, 126 189, 119 185 Z"
            fill={ac.dark}
          />
          <Path
            d="M123 185 L122 192 M129 186 L129 193 M136 185 L137 192"
            stroke={ac.light}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <Path
            d="M40 132 C66 150, 134 150, 160 132 C164 143, 161 153, 153 158 C128 171, 72 171, 47 158 C39 153, 36 143, 40 132 Z"
            fill={`url(#${outfitGrad})`}
          />
        </G>
      )}
      {config.outfit === "sweater" && (
        <G clipPath={`url(#${bodyClip})`}>
          <Path
            d="M24 132 C58 147, 142 147, 176 132 L176 208 L24 208 Z"
            fill={`url(#${outfitGrad})`}
          />
          <Path
            d="M40 133 C68 149, 132 149, 160 133 L160 146 C132 161, 68 161, 40 146 Z"
            fill={ac.dark}
            opacity="0.38"
          />
          <Path
            d="M34 166 Q100 179 166 166"
            stroke="#fff"
            strokeWidth="7"
            opacity="0.28"
            fill="none"
          />
        </G>
      )}
      {config.outfit === "vest" && (
        <G clipPath={`url(#${bodyClip})`}>
          <Path
            d="M24 132 C58 147, 142 147, 176 132 L176 208 L24 208 Z"
            fill="#f7f9f8"
          />
          <Path
            d="M24 132 L78 138 L100 164 L100 208 L24 208 Z"
            fill={`url(#${outfitGrad})`}
          />
          <Path
            d="M176 132 L122 138 L100 164 L100 208 L176 208 Z"
            fill={`url(#${outfitGrad})`}
          />
          <Circle cx="100" cy="172" r="2.8" fill="#fbbf24" />
          <Circle cx="100" cy="185" r="2.8" fill="#fbbf24" />
          <Path
            d="M100 144 L86 137 C82 142, 82 148, 86 152 Z"
            fill={ac.dark}
          />
          <Path
            d="M100 144 L114 137 C118 142, 118 148, 114 152 Z"
            fill={ac.dark}
          />
          <Circle cx="100" cy="144.5" r="4.5" fill={ac.light} />
        </G>
      )}
      {config.outfit === "dress" && (
        <G clipPath={`url(#${bodyClip})`}>
          <Path
            d="M24 134 C56 148, 144 148, 176 134 L176 208 L24 208 Z"
            fill={`url(#${outfitGrad})`}
          />
          <Path
            d="M56 136 C65 155, 89 156, 99 144 C92 137, 75 133, 56 136 Z"
            fill="#fff"
          />
          <Path
            d="M144 136 C135 155, 111 156, 101 144 C108 137, 125 133, 144 136 Z"
            fill="#fff"
          />
          <Path
            d="M100 148 L88 141 C84 145, 84 151, 88 154 Z"
            fill={ac.dark}
          />
          <Path
            d="M100 148 L112 141 C116 145, 116 151, 112 154 Z"
            fill={ac.dark}
          />
          <Circle cx="100" cy="148" r="3.8" fill={ac.light} />
        </G>
      )}
      {config.outfit === "cardigan" && (
        <G clipPath={`url(#${bodyClip})`}>
          <Path
            d="M24 132 C58 146, 142 146, 176 132 L176 208 L24 208 Z"
            fill="#fffaf7"
          />
          <Path
            d="M24 131 C48 140, 70 145, 86 147 L81 208 L24 208 Z"
            fill={`url(#${outfitGrad})`}
          />
          <Path
            d="M176 131 C152 140, 130 145, 114 147 L119 208 L176 208 Z"
            fill={`url(#${outfitGrad})`}
          />
          <Circle cx="80" cy="162" r="3" fill="#fff" />
          <Circle cx="79" cy="176" r="3" fill="#fff" />
          <Circle cx="78" cy="190" r="3" fill="#fff" />
        </G>
      )}

      {/* Expressions (gentle & empathetic + AI/micro reactions) */}
      {isExpenseShock ? (
        <G>
          <Circle cx="83" cy="98" r="6.4" fill="#231d19" />
          <Circle cx="85" cy="95.5" r="2.2" fill="#fff" />
          <Circle cx="117" cy="98" r="6.4" fill="#231d19" />
          <Circle cx="119" cy="95.5" r="2.2" fill="#fff" />
          <Path d="M74 87 Q82 83 89 87" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <Path d="M111 87 Q118 83 126 87" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <Ellipse cx="100" cy="112" rx="4.5" ry="5.2" fill="#d06b6b" stroke="#3a2c24" strokeWidth="2" />
        </G>
      ) : isSparkleEyes ? (
        <G>
          <Circle cx="83" cy="98" r="6" fill="#231d19" />
          <Path d="M83 93 L84.2 96.8 L88 98 L84.2 99.2 L83 103 L81.8 99.2 L78 98 L81.8 96.8 Z" fill="#fef08a" />
          <Circle cx="117" cy="98" r="6" fill="#231d19" />
          <Path d="M117 93 L118.2 96.8 L122 98 L118.2 99.2 L117 103 L115.8 99.2 L112 98 L115.8 96.8 Z" fill="#fef08a" />
          <Path d="M92 109 Q100 117 108 109" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </G>
      ) : isWink ? (
        <G>
          <Ellipse cx="83" cy="98" rx="5.3" ry="6" fill="#231d19" />
          <Circle cx="85" cy="95.5" r="2" fill="#fff" />
          <Path d="M109 99 Q117 92 125 99" stroke="#231d19" strokeWidth="3.6" strokeLinecap="round" fill="none" />
          <Path d="M93 109 Q100 115 107 109" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </G>
      ) : isYawn ? (
        <G>
          <Path d="M75 98 Q83 104 91 98" stroke="#231d19" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <Path d="M109 98 Q117 104 125 98" stroke="#231d19" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <Ellipse cx="100" cy="113" rx="5.2" ry="6.2" fill="#d06b6b" stroke="#3a2c24" strokeWidth="2" />
        </G>
      ) : displayMood === "happy" ? (
        <G>
          <Path
            d="M75 99 Q83 90 91 99"
            stroke="#231d19"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M109 99 Q117 90 125 99"
            stroke="#231d19"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <Path d="M92 108 Q100 118 108 108 Z" fill="#d06b6b" />
          <Path
            d="M92 108 Q100 118 108 108"
            stroke="#3a2c24"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        </G>
      ) : displayMood === "sleepy" ? (
        <G>
          <Path
            d="M75 98 Q83 104 91 98"
            stroke="#231d19"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M109 98 Q117 104 125 98"
            stroke="#231d19"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <Ellipse cx="100" cy="111" rx="3.4" ry="2.4" fill="#3a2c24" opacity="0.75" />
        </G>
      ) : displayMood === "worried" ? (
        <G>
          <Ellipse cx="83" cy="99" rx="5.2" ry="5.8" fill="#231d19" />
          <Circle cx="84.8" cy="96.6" r="1.9" fill="#fff" />
          <Ellipse cx="117" cy="99" rx="5.2" ry="5.8" fill="#231d19" />
          <Circle cx="118.8" cy="96.6" r="1.9" fill="#fff" />
          <Path d="M76 89 Q82 86 88 89" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.65" />
          <Path d="M112 89 Q118 86 124 89" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.65" />
          <Path d="M94 111 Q100 113.5 106 111" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </G>
      ) : displayMood === "alert" ? (
        <G>
          <Ellipse cx="83" cy="99" rx="5.5" ry="6.2" fill="#231d19" />
          <Circle cx="84.8" cy="96.5" r="2.1" fill="#fff" />
          <Ellipse cx="117" cy="99" rx="5.5" ry="6.2" fill="#231d19" />
          <Circle cx="118.8" cy="96.5" r="2.1" fill="#fff" />
          <Path d="M75 89 Q81 86 88 84" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.72" />
          <Path d="M125 89 Q119 86 112 84" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.72" />
          <Path d="M94 112 Q100 109 106 112" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </G>
      ) : displayMood === "confused" ? (
        <G>
          <Ellipse cx="83" cy="97" rx="5.6" ry="6.6" fill="#231d19" />
          <Circle cx="85" cy="94.5" r="2.1" fill="#fff" />
          <Ellipse cx="117" cy="99" rx="4.8" ry="4.4" fill="#231d19" />
          <Path d="M74 87 Q82 82 89 87" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <Path d="M111 91 L125 91" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" />
          <Path d="M95 111 Q100 108 105 111" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </G>
      ) : displayMood === "annoyed" ? (
        <G>
          <Rect x="76" y="96" width="14" height="5" rx="2.5" fill="#231d19" />
          <Rect x="110" y="96" width="14" height="5" rx="2.5" fill="#231d19" />
          <Path d="M75 90 L89 94" stroke="#3a2c24" strokeWidth="2.8" strokeLinecap="round" />
          <Path d="M125 90 L111 94" stroke="#3a2c24" strokeWidth="2.8" strokeLinecap="round" />
          <Path d="M93 111 Q100 107.5 107 111" stroke="#3a2c24" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </G>
      ) : displayMood === "angry" ? (
        <G>
          <Ellipse cx="83" cy="99" rx="5.6" ry="5.6" fill="#231d19" />
          <Circle cx="84.5" cy="97.5" r="1.8" fill="#fff" />
          <Ellipse cx="117" cy="99" rx="5.6" ry="5.6" fill="#231d19" />
          <Circle cx="118.5" cy="97.5" r="1.8" fill="#fff" />
          <Path d="M73 88 L90 95" stroke="#2c1d18" strokeWidth="3.6" strokeLinecap="round" />
          <Path d="M127 88 L110 95" stroke="#2c1d18" strokeWidth="3.6" strokeLinecap="round" />
          <Path d="M91 113 Q100 105 109 113" stroke="#3a2c24" strokeWidth="3" strokeLinecap="round" fill="none" />
        </G>
      ) : (
        <G>
          <Ellipse cx="83" cy="98" rx="5.3" ry="6" fill="#231d19" />
          <Circle cx="85" cy="95.5" r="2" fill="#fff" />
          <Ellipse cx="117" cy="98" rx="5.3" ry="6" fill="#231d19" />
          <Circle cx="119" cy="95.5" r="2" fill="#fff" />
          <Path
            d={
              displayMood === "balanced"
                ? "M93 109 Q100 115 107 109"
                : "M95 109 Q100 112.5 105 109"
            }
            stroke="#3a2c24"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
        </G>
      )}

      {config.lashes && displayMood !== "sleepy" && (
        <G stroke="#231d19" strokeWidth="1.8" strokeLinecap="round">
          <Path d="M77.5 94 L74.5 91.5 M80 92.2 L78.5 89.2" />
          <Path d="M122.5 94 L125.5 91.5 M120 92.2 L121.5 89.2" />
        </G>
      )}

      {/* Front hair */}
      {clipFrontHair ? (
        <G clipPath={`url(#${bodyClip})`}>
          <Path
            d="M22 94 L22 24 L178 24 L178 94 C152 74, 128 69, 112 78 C104 67, 96 67, 88 78 C72 69, 48 74, 22 94 Z"
            fill={`url(#${hairGrad})`}
          />
          <Path
            d="M74 58 C88 51, 112 51, 126 58"
            stroke={ac.hairLight}
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.45"
            fill="none"
          />
        </G>
      ) : (
        <G>
          {config.hair === "tuft" && !coversTop && (
            <Path
              d="M85 55 C77 35, 92 22, 102 39 C108 22, 125 31, 116 54 C108 61, 93 61, 85 55 Z"
              fill={`url(#${hairGrad})`}
            />
          )}
          {(config.hair === "fluffy" || config.hair === "afro") && !coversTop && (
            <G fill={`url(#${hairGrad})`}>
              <Circle cx="64" cy="72" r="14" />
              <Circle cx="84" cy="59" r="15.5" />
              <Circle cx="104" cy="56" r="16" />
              <Circle cx="122" cy="61" r="15" />
              <Circle cx="138" cy="73" r="13.5" />
            </G>
          )}
          {config.hair === "sprout" &&
            (coversTop ? (
              <Path d="M126 52 Q144 38 148 54 Q134 62 126 52 Z" fill="#10b981" />
            ) : (
              <G>
                <Path
                  d="M100 50 C100 38, 100 34, 101 28"
                  stroke="#059669"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <Path
                  d="M100 32 C84 28, 76 16, 84 12 C93 9, 102 20, 100 32 Z"
                  fill="#34d399"
                />
                <Path
                  d="M100 30 C116 24, 124 14, 116 10 C107 7, 99 18, 100 30 Z"
                  fill="#10b981"
                />
              </G>
            ))}
        </G>
      )}

      {/* Hats & head accessories */}
      {config.hat === "beanie" && (
        <G>
          <Circle cx="100" cy="32" r="10" fill={ac.light} />
          <Path d="M58 80 C58 47, 76 34, 100 34 C124 34, 142 47, 142 80 Z" fill={`url(#${hatGrad})`} />
          <Rect x="52" y="67" width="96" height="19" rx="9.5" fill={ac.dark} />
        </G>
      )}
      {config.hat === "cap" && (
        <G>
          <Path d="M58 81 C58 49, 76 37, 100 37 C124 37, 142 49, 142 81 Z" fill={`url(#${hatGrad})`} />
          <Path d="M53 75 C74 67, 128 67, 154 79 C160 82, 157 88, 148 88 C124 84, 76 82, 55 86 C49 87, 48 77, 53 75 Z" fill={ac.dark} />
        </G>
      )}
      {config.hat === "bucket" && (
        <G>
          <Ellipse cx="100" cy="79" rx="58" ry="13" fill={ac.dark} />
          <Path d="M62 78 L68 50 C70 41, 130 41, 132 50 L138 78 Z" fill={`url(#${hatGrad})`} />
          <Path d="M42 79 Q100 93 158 79 Q140 71 100 73 Q60 71 42 79 Z" fill={`url(#${hatGrad})`} />
        </G>
      )}
      {config.hat === "crown" && (
        <G>
          <Path d="M74 62 L69 38 L88 49 L100 30 L112 49 L131 38 L126 62 Z" fill={`url(#${crownGrad})`} stroke="#b45309" strokeWidth="1.8" />
          <Rect x="72" y="57" width="56" height="9" rx="4.5" fill="#d97706" />
          <Circle cx="100" cy="61.5" r="2.6" fill="#10b981" />
        </G>
      )}
      {config.hat === "bow" && (
        <G rotation={14} origin="122, 52">
          <Path d="M122 52 C106 38, 92 40, 92 53 C92 66, 106 68, 122 52 Z" fill={`url(#${hatGrad})`} />
          <Path d="M122 52 C138 38, 152 40, 152 53 C152 66, 138 68, 122 52 Z" fill={`url(#${hatGrad})`} />
          <Circle cx="122" cy="52" r="8" fill={ac.dark} />
        </G>
      )}
      {config.hat === "flower" && (
        <G>
          <Circle cx="128" cy="52" r="8" fill={ac.light} />
          <Circle cx="138" cy="59" r="8" fill={ac.light} />
          <Circle cx="134" cy="70" r="8" fill={ac.light} />
          <Circle cx="122" cy="70" r="8" fill={ac.light} />
          <Circle cx="118" cy="59" r="8" fill={ac.light} />
          <Circle cx="128" cy="62" r="7" fill="#fbbf24" />
        </G>
      )}

      {/* Subtle mood & reaction particles */}
      {aiState === "thinking" && (
        <G fill="#10b981">
          <Circle cx="148" cy="64" r="4" />
          <Circle cx="158" cy="54" r="3" opacity="0.8" />
          <Circle cx="166" cy="44" r="2.2" opacity="0.6" />
        </G>
      )}
      {isExpenseShock && (
        <SvgText x="148" y="68" fill="#ef4444" fontSize="26" fontWeight="bold">!</SvgText>
      )}
      {displayMood === "annoyed" && (
        <Path d="M150 56 C146 63, 146 68, 150 68 C154 68, 154 63, 150 56 Z" fill="#38bdf8" opacity="0.85" />
      )}
      {isDance && (
        <G fill="#10b981">
          <SvgText x="144" y="66" fontSize="16" fontWeight="bold">♪</SvgText>
          <SvgText x="158" y="52" fontSize="14" fontWeight="bold">♫</SvgText>
        </G>
      )}
      {isSigh && (
        <G fill="#94a3b8" opacity="0.65">
          <Circle cx="146" cy="108" r="3.5" />
          <Circle cx="155" cy="104" r="5" />
        </G>
      )}
      {displayMood === "idle" && !aiState && (
        <G fill={moodMeta.color}>
          <Circle cx="152" cy="64" r="4" />
          <Circle cx="163" cy="54" r="2.8" />
        </G>
      )}
      {displayMood === "happy" && (
        <Path d="M38 66 L41 56 L44 66 L54 69 L44 72 L41 82 L38 72 L28 69 Z" fill="#34d399" />
      )}
      {displayMood === "balanced" && (
        <Circle cx="156" cy="64" r="4" fill="#38bdf8" opacity="0.85" />
      )}
      {displayMood === "worried" && (
        <G fill="#e6a84c" opacity="0.8">
          <Circle cx="150" cy="68" r="3.6" />
          <Circle cx="159" cy="59" r="2.4" />
        </G>
      )}
      {displayMood === "alert" && (
        <G fill="#e5837a" opacity="0.8">
          <Circle cx="150" cy="68" r="3.6" />
          <Circle cx="160" cy="58" r="2.6" />
        </G>
      )}
      {displayMood === "sleepy" && (
        <G fill="#818cf8">
          <SvgText x="136" y="72" fontSize="14" fontWeight="bold">z</SvgText>
          <SvgText x="148" y="58" fontSize="18" fontWeight="bold">Z</SvgText>
        </G>
      )}
      {displayMood === "confused" && (
        <SvgText x="146" y="68" fill="#38bdf8" fontSize="24" fontWeight="bold">?</SvgText>
      )}
      {displayMood === "angry" && (
        <G stroke="#ef4444" strokeWidth="3" strokeLinecap="round" fill="none">
          <Path d="M144 52 Q151 59 144 66" />
          <Path d="M162 52 Q155 59 162 66" />
          <Path d="M146 50 Q153 57 160 50" />
          <Path d="M146 68 Q153 61 160 68" />
        </G>
      )}
    </Svg>
  );
}
