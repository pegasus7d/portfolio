import Still from "@/components/ui/Still";
import "./keeper.css";

/** The top of the blog: the keeper's desk at night, with the logbook open. One still picture from the real 3D world, and the flicker of the lamp is CSS. */
export default function Desk() {
  return (
    <div className="kr-scene">
      <div className="kr-frame">
        <Still
          wide="/world/logbook-wide-1440.avif 1440w, /world/logbook-wide-2880.avif 2880w"
          tall="/world/logbook-tall-390.avif 390w, /world/logbook-tall-780.avif 780w"
          old="/world/logbook-wide-1440.webp"
          seen="The keeper's desk in the lighthouse at night. An oil lamp lights an open logbook, and behind the wet window lie the sea and the lights of the harbour."
          width={1440}
          height={900}
        />
        <i className="kr-flame" aria-hidden="true" />
      </div>
    </div>
  );
}
