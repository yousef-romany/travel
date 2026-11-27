"use client";

import { BackgroundVideo } from "@/components/ui/background-video";

// Egypt travel videos from Cloudinary, delivered resized and compressed
// (f_auto,q_auto:eco,w_1280: the first one drops from ~59MB to ~27MB).
const CLOUDINARY_VIDEO = "https://res.cloudinary.com/dir8ao2mt/video/upload/f_auto,q_auto:eco,w_1280";
const HERO_VIDEOS = [
  `${CLOUDINARY_VIDEO}/v1763922614/Egypt_Unmatched_Diversity_fbtjmf.mp4`,
  `${CLOUDINARY_VIDEO}/v1763922583/Let_s_Go_-_Egypt_A_Beautiful_Destinations_Original_1_ayt7re.mp4`,
  `${CLOUDINARY_VIDEO}/v1763922572/This_is_Egypt_x6b0oo.mp4`,
  `${CLOUDINARY_VIDEO}/v1763922524/Escape_to_Egypt_Cinematic_Film_lfq32y.mp4`,
];

// LCP image shown before (and on mobile instead of) the video.
const HERO_POSTER = "https://res.cloudinary.com/dir8ao2mt/image/upload/v1764631854/__1_l2obyo.jpg";

interface HeroClientProps {
  children: React.ReactNode;
}

export default function HeroClient({ children }: HeroClientProps) {
  return (
    <BackgroundVideo
      videos={HERO_VIDEOS}
      priority
      poster={HERO_POSTER}
      autoRotate
      rotationInterval={30000}
    >
      {children}
    </BackgroundVideo>
  );
}
