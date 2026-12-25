/**
 * Film "Calm tube": one big tube, seen straight on. It turns slowly on its own
 * line until the name faces us, rests, and gives way to the logo. The camera
 * only comes a little closer.
 */
import { buildSweptTube, inOut, lerp, out3, seg, straight } from "../studio.js";

export const DURATION = 8;

const TURN = [-0.8, 4.1];
const LEAVE = [5.3, 6.1];
const LOGO = [6.1, 7.1];

export function makeFilm({ tall, maxAniso, stage, film, front, light, fade, logo, logoW, run }) {
  const LEN = tall ? 9.4 : 12.5;
  const room = stage();
  const tube = buildSweptTube(maxAniso, { segs: 2 });
  const bar = straight(LEN, 1);
  tube.set(bar, { letters: tall ? 0.077 : 0.112 });
  room.add(tube.group);
  const ends = tube.points(bar, 1);

  const logoStage = stage();
  logo.group.scale.setScalar(logoW);
  logo.solid.visible = false;
  logoStage.add(logo.group);
  front(logoStage);

  const pose = (t) => {
    const showLogo = t >= LOGO[0];
    room.visible = !showLogo;
    logoStage.visible = showLogo;
    fade(showLogo ? inOut(seg(t, ...LOGO)) : 1 - inOut(seg(t, ...LEAVE)));
    if (showLogo) {
      logo.group.scale.setScalar(logoW * lerp(0.965, 1, out3(seg(t, LOGO[0], 7.8))));
      return;
    }
    light(lerp(-0.45, -1.1, inOut(seg(t, 0, 5.4))), 0);
    tube.group.rotation.x = lerp(1.75, 0, inOut(seg(t, ...TURN)));
    film(room, ends, 1.12, [0, 0, 0], 0.95, lerp(1.07, 1, seg(t, 0, LEAVE[1])));
  };
  return run(pose);
}
