import { memo, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, type SharedValue } from "react-native-reanimated";

interface FallingLettersProps {
  color: string;
}

// Giriş/kayıt kartının arkasında sürekli yağan "dentsocia" harfleri.
// Fizik (yerçekimi, zemin/duvar, harfler arası çarpışma, yuvarlanma, yığılma) tamamen UI iş parçacığında,
// bir worklet içinde çalışır; JS iş parçacığı kare başına hiçbir iş yapmaz → kasma olmaz.
// Her harf daire olarak modellenir (çarpışma ve yığılma için yeterli); bir harf havuzdan (sabit sayıda
// yuva) alınır, ilk temastan 1,5 sn sonra solup havuza geri döner.
const WORD = "dentsocia";
const SLOTS = 40;
const SPAWN_EVERY_MS = 300;
const LANDED_HOLD_MS = 1500;
const FADE_OUT_MS = 2800;
const GRAVITY = 0.0005; // px/ms²
const RESTITUTION = 0.28;

// Yuva başına düz dizi düzeni.
const STRIDE = 10;
const ACTIVE = 0;
const X = 1;
const Y = 2;
const ANGLE = 3;
const VX = 4;
const VY = 5;
const SPIN = 6;
const LANDED_AT = 7; // 0 = henüz temas etmedi
const ALPHA = 8;

interface SlotSpec {
  char: string;
  fontSize: number;
  radius: number;
  baseOpacity: number;
}

const SPECS: SlotSpec[] = Array.from({ length: SLOTS }, (_, i) => {
  const fontSize = 18 + ((i * 7) % 15);
  return { char: WORD[i % WORD.length] ?? "d", fontSize, radius: fontSize * 0.4, baseOpacity: 0.2 + ((i * 13) % 20) / 100 };
});
const RADII = SPECS.map((spec) => spec.radius);

export function FallingLetters({ color }: FallingLettersProps) {
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const data = useSharedValue<number[]>(new Array(SLOTS * STRIDE).fill(0));
  const sinceSpawn = useSharedValue(0);

  useFrameCallback((frame) => {
    "worklet";
    const w = width.value;
    const h = height.value;
    if (w === 0 || h === 0 || reduceMotion) return;
    const dt = Math.min(frame.timeSincePreviousFrame ?? 16, 32);
    const now = frame.timestamp;

    sinceSpawn.value += dt;
    data.modify((d) => {
      "worklet";
      if (sinceSpawn.value >= SPAWN_EVERY_MS) {
        sinceSpawn.value = 0;
        for (let i = 0; i < SLOTS; i += 1) {
          const o = i * STRIDE;
          if (d[o + ACTIVE] === 0) {
            const r = RADII[i] ?? 10;
            d[o + ACTIVE] = 1;
            d[o + X] = r + Math.random() * Math.max(1, w - 2 * r);
            d[o + Y] = -r * 2;
            d[o + ANGLE] = (Math.random() - 0.5) * 1.6;
            d[o + VX] = (Math.random() - 0.5) * 0.08;
            d[o + VY] = 0;
            d[o + SPIN] = (Math.random() - 0.5) * 0.006;
            d[o + LANDED_AT] = 0;
            d[o + ALPHA] = 1;
            break;
          }
        }
      }

      // Entegrasyon + zemin/duvar.
      for (let i = 0; i < SLOTS; i += 1) {
        const o = i * STRIDE;
        if (d[o + ACTIVE] === 0) continue;
        const r = RADII[i] ?? 10;
        d[o + VY] += GRAVITY * dt;
        d[o + X] += d[o + VX] * dt;
        d[o + Y] += d[o + VY] * dt;
        d[o + ANGLE] += d[o + SPIN] * dt;
        if (d[o + X] < r) {
          d[o + X] = r;
          d[o + VX] = Math.abs(d[o + VX]) * RESTITUTION;
        } else if (d[o + X] > w - r) {
          d[o + X] = w - r;
          d[o + VX] = -Math.abs(d[o + VX]) * RESTITUTION;
        }
        if (d[o + Y] > h - r) {
          d[o + Y] = h - r;
          if (d[o + VY] > 0.03) d[o + VY] = -d[o + VY] * RESTITUTION;
          else d[o + VY] = 0;
          d[o + VX] *= 0.94; // zemin sürtünmesi
          d[o + SPIN] = d[o + VX] / r; // yuvarlanma
          if (d[o + LANDED_AT] === 0) d[o + LANDED_AT] = now;
        }
        d[o + SPIN] *= 0.995;
      }

      // Harfler arası çarpışma (daire-daire), iki çözüm turu.
      for (let pass = 0; pass < 2; pass += 1) {
        for (let i = 0; i < SLOTS; i += 1) {
          const a = i * STRIDE;
          if (d[a + ACTIVE] === 0) continue;
          const ra = RADII[i] ?? 10;
          for (let j = i + 1; j < SLOTS; j += 1) {
            const b = j * STRIDE;
            if (d[b + ACTIVE] === 0) continue;
            const rb = RADII[j] ?? 10;
            const dx = d[b + X] - d[a + X];
            const dy = d[b + Y] - d[a + Y];
            const minDist = ra + rb;
            const distSq = dx * dx + dy * dy;
            if (distSq >= minDist * minDist || distSq === 0) continue;
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const massA = ra * ra;
            const massB = rb * rb;
            const total = massA + massB;
            const push = minDist - dist;
            d[a + X] -= nx * push * (massB / total);
            d[a + Y] -= ny * push * (massB / total);
            d[b + X] += nx * push * (massA / total);
            d[b + Y] += ny * push * (massA / total);
            const vn = (d[b + VX] - d[a + VX]) * nx + (d[b + VY] - d[a + VY]) * ny;
            if (vn < 0) {
              const e = vn < -0.05 ? RESTITUTION : 0;
              const impulse = (-(1 + e) * vn) / (1 / massA + 1 / massB);
              d[a + VX] -= (impulse * nx) / massA;
              d[a + VY] -= (impulse * ny) / massA;
              d[b + VX] += (impulse * nx) / massB;
              d[b + VY] += (impulse * ny) / massB;
              // Sürtünme: temas yüzeyinde dönüş.
              d[a + SPIN] += ((d[b + VX] - d[a + VX]) * -ny + (d[b + VY] - d[a + VY]) * nx) * 0.004;
              d[b + SPIN] += ((d[b + VX] - d[a + VX]) * -ny + (d[b + VY] - d[a + VY]) * nx) * 0.004;
            }
            if (d[a + LANDED_AT] === 0) d[a + LANDED_AT] = now;
            if (d[b + LANDED_AT] === 0) d[b + LANDED_AT] = now;
          }
        }
      }

      // Solma ve havuza dönüş.
      for (let i = 0; i < SLOTS; i += 1) {
        const o = i * STRIDE;
        if (d[o + ACTIVE] === 0 || d[o + LANDED_AT] === 0) continue;
        const faded = (now - d[o + LANDED_AT] - LANDED_HOLD_MS) / FADE_OUT_MS;
        if (faded >= 1) d[o + ACTIVE] = 0;
        else d[o + ALPHA] = faded > 0 ? 1 - faded : 1;
      }
      return d;
    });
  });

  function handleLayout(event: LayoutChangeEvent) {
    const { width: nextWidth, height: nextHeight } = event.nativeEvent.layout;
    // Klavye kartı küçültünce animasyon sıfırlanmasın: tuval en büyük (klavyesiz) yükseklikte sabit kalır.
    setSize((current) => {
      const keepHeight = Math.max(nextHeight, current.height);
      const sameWidth = Math.abs(current.width - nextWidth) < 1;
      const next = sameWidth && keepHeight === current.height ? current : { width: nextWidth, height: keepHeight };
      width.value = next.width;
      height.value = next.height;
      return next;
    });
  }

  if (reduceMotion) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={handleLayout} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.canvas, { width: size.width, height: size.height }]}>
        {SPECS.map((spec, index) => (
          <Letter key={index} index={index} spec={spec} data={data} color={color} />
        ))}
      </View>
    </View>
  );
}

const Letter = memo(function LetterView({ index, spec, data, color }: { index: number; spec: SlotSpec; data: SharedValue<number[]>; color: string }) {
  const box = spec.radius * 2;
  const animatedStyle = useAnimatedStyle(() => {
    const o = index * STRIDE;
    const d = data.value;
    const active = d[o + ACTIVE] === 1;
    return {
      opacity: active ? (d[o + ALPHA] ?? 1) * spec.baseOpacity : 0,
      transform: [{ translateX: (d[o + X] ?? 0) - spec.radius }, { translateY: (d[o + Y] ?? 0) - spec.radius }, { rotate: `${d[o + ANGLE] ?? 0}rad` }],
    };
  });
  return (
    <Animated.View style={[styles.box, { width: box, height: box }, animatedStyle]}>
      <Animated.Text style={[styles.letter, { fontSize: spec.fontSize, lineHeight: box * 1.4, color }]} numberOfLines={1}>
        {spec.char}
      </Animated.Text>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  canvas: { position: "absolute", left: 0, top: 0 },
  box: { position: "absolute", left: 0, top: 0, alignItems: "center", justifyContent: "center", opacity: 0 },
  letter: { fontWeight: "800", letterSpacing: -0.5, textAlign: "center", width: 80 },
});
