import Button from "@/components/ui/Button";
import Scene from "@/components/ui/Scene";
import "@/components/ui/scene.css";
import "./not-found.css";

const FOG = {
  seen: "A small red boat with its lamp on drifts in thick fog before dawn. Ahead, the light of the lighthouse comes through and shows the way home.",
  wide: "/world/lost-wide-1440.avif 1440w, /world/lost-wide-2880.avif 2880w",
  tall: "/world/lost-tall-390.avif 390w, /world/lost-tall-780.avif 780w",
  old: "/world/lost-wide-1440.webp",
};

export default function NotFound() {
  return (
    <div className="lost">
      <Scene picture={FOG}>
        <i className="lost-light" aria-hidden="true" />
      </Scene>
      <div className="page">
        <div className="sn-words lost-words">
          <p className="lost-number">404</p>
          <h1>Page not found</h1>
          <p>The page you are looking for does not exist or has been moved.</p>
          <Button look="main" href="/">
            Back to home
          </Button>
        </div>
      </div>
    </div>
  );
}
