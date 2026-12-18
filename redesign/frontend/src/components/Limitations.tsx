"use client";

import { CheckCircle, Gear, Siren, XCircle, type Icon } from "@phosphor-icons/react";
import { IconBadge } from "@/components/ui";

/** What the tool can and cannot do. Text from the Streamlit app (ui/limitations.py). */
export function Limitations() {
  return (
    <section className="mk-rise space-y-6 rounded-2xl border border-line bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-plum-dark">গুরুত্বপূর্ণ সীমাবদ্ধতা</h2>
      <List
        title="মাতৃকণ্ঠ কী করতে পারে?"
        icon={CheckCircle}
        tone="bg-green-50 text-green-700"
        items={[
          "বাংলা বক্তব্য থেকে সম্ভাব্য মাতৃস্বাস্থ্য-সংক্রান্ত লক্ষণ শনাক্ত করার চেষ্টা করে।",
          "শনাক্ত তথ্যের ভিত্তিতে একটি প্রাথমিক স্ক্রিনিং অগ্রাধিকার দেখায়।",
          "সম্ভাব্য পরবর্তী পদক্ষেপ সম্পর্কে বাংলা ভাষায় সাধারণ নির্দেশনা দেয়।",
          "স্বাস্থ্যকর্মীর জন্য মূল্যায়নের রেকর্ড সংরক্ষণ করে।",
        ]}
      />
      <List
        title="মাতৃকণ্ঠ কী করতে পারে না?"
        icon={XCircle}
        tone="bg-red-50 text-red-600"
        items={[
          "এটি রোগ নির্ণয় করতে পারে না।",
          "এটি চিকিৎসক বা প্রশিক্ষিত স্বাস্থ্যকর্মীর বিকল্প নয়।",
          "এটি ওষুধ নির্ধারণ বা চিকিৎসা শুরু করার নির্দেশ দেয় না।",
          "এটি জরুরি চিকিৎসার বিকল্প নয়।",
        ]}
      />
      <List
        title="প্রযুক্তিগত ও ক্লিনিক্যাল সীমাবদ্ধতা"
        icon={Gear}
        tone="bg-amber-50 text-amber-700"
        items={[
          "কথা থেকে লেখা তৈরিতে (speech-to-text) ভুল হতে পারে।",
          "AI ভুলভাবে লক্ষণ শনাক্ত করতে পারে।",
          "Keyword-based fallback সীমিত এবং সব ধরনের বাংলা বক্তব্য বুঝতে পারে না।",
          "ঝুঁকি নির্ধারণের নিয়মগুলো প্রাথমিক ডেমো নিয়ম; WHO বা DGHS-এর অনুমোদিত ক্লিনিক্যাল প্রোটোকল নয়।",
          "বাস্তব ব্যবহারের আগে প্রসূতি ও জনস্বাস্থ্য বিশেষজ্ঞের পর্যালোচনা প্রয়োজন।",
          "স্থানীয় হাসপাতাল ও রেফারেল ব্যবস্থার সঙ্গে সংযোগ স্থাপন করা হয়নি।",
          "ডেমোতে কেবল কাল্পনিক তথ্য ব্যবহার করুন।",
        ]}
      />
      <div className="flex gap-3 rounded-xl border-2 border-red-200 bg-red-50 p-4 text-red-900">
        <IconBadge icon={Siren} className="bg-red-100 text-red-600" />
        <div>
        <h3 className="font-semibold">জরুরি সতর্কতা</h3>
        <p className="mt-1">
          গুরুতর বা উদ্বেগজনক কোনো লক্ষণ দেখা দিলে AI-এর উত্তরের অপেক্ষা না করে নিকটস্থ হাসপাতাল বা জরুরি মাতৃস্বাস্থ্য
          সেবাকেন্দ্রে যান।
        </p>
        </div>
      </div>
    </section>
  );
}

function List({ title, items, icon, tone }: { title: string; items: string[]; icon: Icon; tone: string }) {
  return (
    <div className="flex gap-3">
      <IconBadge icon={icon} className={tone} />
      <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      </div>
    </div>
  );
}
