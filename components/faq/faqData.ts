export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const faqList: FaqItem[] = [
  {
    id: "hardware",
    question: "Do I need to buy extra hardware or ear tags?",
    answer: "You can use text chat in a browser. The planned photo and record tools are designed around everyday phones and computers.",
  },
  {
    id: "accuracy",
    question: "How accurate is the AI image diagnostics?",
    answer: "Image diagnostics are planned. VetMate has no validated diagnostic accuracy figure. Speak with a veterinarian about an animal that is unwell.",
  },
  {
    id: "vet-sharing",
    question: "Can I share my farm records directly with my veterinarian?",
    answer: "Record sharing and exports are planned. A shared veterinary record is not available yet.",
  },
  {
    id: "offline",
    question: "What if I have poor internet connectivity on my farm?",
    answer: "The current assistant needs an internet connection. Offline entry and later syncing are roadmap features.",
  },
  {
    id: "security",
    question: "Is my farm and livestock data kept private?",
    answer: "Animal record storage and sharing controls are planned. Text entered in the current assistant is sent to Google for processing.",
  },
];
