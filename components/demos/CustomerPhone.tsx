"use client";

import { Bubble, Receipt, Stamp, Thread } from "@/components/stageshow/kit/messages";
import { Phone } from "@/components/stageshow/kit/phone";

/** The first customer's phone. The message lands once, however many servers it took. */
export default function CustomerPhone({ name, text, arrived, replied }: { name: string; text: string; arrived: boolean; replied: boolean }) {
  return (
    <div className="cp-phone ss-stage" data-theme="light" aria-hidden="true">
      <Phone width={236} time="9:41">
        <div className="wa">
          <header><i>M</i><div><b>Maple &amp; Co</b><span>{name}&apos;s phone</span></div></header>
          <Thread app="imessage" className="wa-thread">
            <Stamp>Today</Stamp>
            {arrived && <Bubble from="them">{text}</Bubble>}
            {replied && <Bubble from="me">Lovely, ordering now</Bubble>}
            <Receipt show={replied}>Delivered</Receipt>
          </Thread>
        </div>
      </Phone>
    </div>
  );
}
