/**
 * Study and parent guides (/guides). Written content, published by the site,
 * that answers what parents search before they pick a class, and links into
 * the matching landing pages. Add a guide by adding an entry here: the index,
 * the article page, the sitemap and llms.txt pick it up.
 *
 * Keep facts general and durable (no exam dates or fees that change yearly).
 */

export type GuideSection = { heading: string; paragraphs: string[]; bullets?: string[] };

export type Guide = {
  slug: string;
  title: string;
  /** Meta description, under 160 characters. */
  description: string;
  /** ISO dates. Update `updated` when the text changes. */
  published: string;
  updated: string;
  intro: string;
  sections: GuideSection[];
  /** Level and subject slugs whose landing pages the guide links to (only if they exist). */
  levels: string[];
  subjects: string[];
};

export const GUIDES: Guide[] = [
  {
    slug: "how-to-choose-a-tuition-class",
    title: "How to Choose a Tuition Class in Sri Lanka: A Parent's Checklist",
    description:
      "What to check before you pay for a tuition class: the teacher, class size, medium, syllabus, past results, fees and travel time.",
    published: "2026-12-09",
    updated: "2026-12-09",
    intro:
      "Most students in Sri Lanka join at least one tuition class before a big exam. A good class saves time and builds confidence; a poor fit wastes months. These are the questions worth asking before you commit.",
    sections: [
      {
        heading: "1. Does the tutor teach your exact syllabus and medium?",
        paragraphs: [
          "The local O/L and A/L syllabus, Cambridge and Edexcel cover different content and use different past papers. Ask which syllabus the class follows and which year's papers they practise with.",
          "Medium matters too. A student who sits the exam in Sinhala, Tamil or English should learn the terms in that language, so check the class is taught in the same medium.",
        ],
      },
      {
        heading: "2. How big is the class, and is it the right format?",
        paragraphs: [
          "Large mass classes are affordable and often run by well-known teachers, but there is little personal attention. Small group classes and individual lessons cost more and suit students who need help with weak areas.",
        ],
        bullets: [
          "Mass class: good for strong, self-driven students and revision.",
          "Group class: a balance of cost and attention.",
          "Individual or home visits: best for catching up or exam nerves.",
          "Online: no travel, and useful when the best tutor lives far away.",
        ],
      },
      {
        heading: "3. How does the tutor track progress?",
        paragraphs: [
          "Ask whether there are regular paper classes or unit tests, whether answers are marked and returned, and whether parents hear about results. A tutor who measures progress can tell you early if something is not working.",
        ],
      },
      {
        heading: "4. Can you try a class first?",
        paragraphs: [
          "Many tutors allow a first class or a short trial. Use it to see how clearly the tutor explains, whether students ask questions, and how your child feels afterwards.",
        ],
      },
      {
        heading: "5. Fees, travel and timetable",
        paragraphs: [
          "Compare the monthly fee with what is included: notes, paper classes and revision sessions. Then add travel time. A slightly more expensive class ten minutes away can be better value than a cheaper one that costs two hours on the bus each week.",
          "Every landing page on this site shows the typical fee range for the tutors listed there, so you can see what is normal in your town before you call.",
        ],
      },
      {
        heading: "6. Read reviews, then talk to the tutor",
        paragraphs: [
          "Reviews from other parents and students help, but a short phone or WhatsApp conversation tells you more. Ask about the syllabus, class size and how they handle missed lessons. A tutor who answers clearly and patiently usually teaches the same way.",
        ],
      },
    ],
    levels: ["ol", "al", "grade-5-scholarship"],
    subjects: ["maths", "science", "english"],
  },
  {
    slug: "al-streams-and-tuition",
    title: "A/L Streams Explained: Which Subjects and Tuition Classes You Need",
    description:
      "The main G.C.E. A/L streams in Sri Lanka, the usual subject combinations, and how to plan tuition classes across the two years.",
    published: "2026-12-09",
    updated: "2026-12-09",
    intro:
      "Choosing an A/L stream decides most of your tuition timetable for the next two years. Here is a plain overview of the main streams, the usual subjects in each, and how students plan their classes.",
    sections: [
      {
        heading: "The main A/L streams",
        paragraphs: [
          "Schools group A/L subjects into streams. Exact combinations depend on the school and the current regulations, so always confirm with your school, but the common pattern is:",
        ],
        bullets: [
          "Physical Science (Maths stream): Combined Mathematics, Physics and Chemistry, or ICT in place of one subject.",
          "Biological Science: Biology, Chemistry and Physics, or Agriculture in place of one subject.",
          "Commerce: Accounting, Business Studies and Economics, with ICT as a common option.",
          "Technology: Engineering or Bio-systems Technology, Science for Technology and one more subject.",
          "Arts: a wide choice of languages, humanities, aesthetic subjects and ICT.",
        ],
      },
      {
        heading: "Theory, revision and paper classes",
        paragraphs: [
          "Most A/L tuition runs in two phases. Theory classes cover the syllabus over the first one to one and a half years. Revision and paper classes follow, focusing on past papers, model papers and timing.",
          "Students often join a theory class with one tutor and a paper class with another. That is normal; just make sure both follow the same syllabus.",
        ],
      },
      {
        heading: "How many classes is too many?",
        paragraphs: [
          "Three subjects with theory and paper classes can mean six or more classes a week. Leave time for self-study: working through papers alone is where most marks are won. If travel eats the week, consider online classes for one subject.",
        ],
      },
      {
        heading: "Choosing a tutor for each subject",
        paragraphs: [
          "Look for tutors who teach your stream's subjects at A/L level specifically, in your medium. Use the A/L pages below to compare tutors by town and see who also teaches online.",
        ],
      },
    ],
    levels: ["al", "london-al"],
    subjects: [
      "combined-maths",
      "physics",
      "chemistry",
      "biology",
      "accounting",
      "economics",
      "ict",
    ],
  },
  {
    slug: "grade-5-scholarship-preparation",
    title: "Grade 5 Scholarship Exam: How to Prepare and Choose a Class",
    description:
      "A calm, practical guide to Grade 5 Scholarship preparation: what the papers test, how classes help, and how to keep the pressure manageable.",
    published: "2026-12-09",
    updated: "2026-12-09",
    intro:
      "The Grade 5 Scholarship exam is often a child's first big exam. Good preparation is steady and age-appropriate. This guide covers what classes can help with and what to look for in a tutor.",
    sections: [
      {
        heading: "What the exam tests",
        paragraphs: [
          "The exam has two papers that test reasoning, language and general knowledge through short and structured questions. Speed and accuracy both matter, so regular timed practice helps more than long lessons.",
        ],
      },
      {
        heading: "When to start classes",
        paragraphs: [
          "Many children start a scholarship class in Grade 4 and move to paper classes in Grade 5. Starting earlier is not always better: young children learn best in short, regular sessions with time to play.",
        ],
      },
      {
        heading: "What a good scholarship class looks like",
        paragraphs: [],
        bullets: [
          "Small enough that the teacher knows each child's weak areas.",
          "Weekly model papers that are marked and returned with comments.",
          "Taught in the same medium your child will sit the exam in.",
          "A teacher who keeps the mood positive, not fearful.",
        ],
      },
      {
        heading: "Keeping pressure in check",
        paragraphs: [
          "Compare your child with their own last paper, not with classmates. Celebrate effort, keep sleep and play in the week, and remember that the exam is one step, not a verdict on your child's future.",
        ],
      },
    ],
    levels: ["grade-5-scholarship", "primary"],
    subjects: ["maths", "sinhala", "tamil", "english"],
  },
  {
    slug: "ol-exam-tuition-plan",
    title: "O/L Exam Preparation: Planning Tuition for Grades 10 and 11",
    description:
      "How to plan O/L tuition across Grades 10 and 11: which subjects usually need a class, when to switch to paper classes, and how to avoid burnout.",
    published: "2026-12-09",
    updated: "2026-12-09",
    intro:
      "O/L results decide which A/L stream a student can choose, so Grades 10 and 11 are busy years. A clear tuition plan helps students cover the syllabus without running out of time or energy.",
    sections: [
      {
        heading: "Which subjects usually need a class",
        paragraphs: [
          "Mathematics, Science and English are the subjects students most often take classes for, because they carry the most weight for A/L stream choices. Add a class for any subject where school marks are falling, rather than for every subject at once.",
        ],
      },
      {
        heading: "A simple two-year plan",
        paragraphs: [],
        bullets: [
          "Grade 10: theory classes for the two or three hardest subjects, with homework every week.",
          "First half of Grade 11: finish the syllabus and start past papers at home.",
          "Last months: paper and revision classes, timed practice, and rest before the exam.",
        ],
      },
      {
        heading: "Signs a class is working",
        paragraphs: [
          "Term test marks are improving, your child can explain what they learned, and homework is checked. If none of these change after a term, talk to the tutor or try another class.",
        ],
      },
    ],
    levels: ["ol", "london-ol", "grade-6-9"],
    subjects: ["maths", "science", "english", "ict", "history"],
  },
  {
    slug: "online-vs-physical-tuition",
    title: "Online or Physical Tuition Classes: Which Suits Your Child?",
    description:
      "The pros and cons of online and in-person tuition in Sri Lanka, and how to make online classes work: devices, data, recordings and attention.",
    published: "2026-12-09",
    updated: "2026-12-09",
    intro:
      "Online classes let students learn from tutors anywhere in Sri Lanka, while physical classes offer structure and face-to-face help. Many students now mix both.",
    sections: [
      {
        heading: "When online classes work well",
        paragraphs: [],
        bullets: [
          "The best tutor for a subject lives far away.",
          "Travel takes more time than the class itself.",
          "The student is self-motivated and has a quiet place to study.",
          "Recordings help with revision before the exam.",
        ],
      },
      {
        heading: "When physical classes are better",
        paragraphs: [],
        bullets: [
          "Younger children who find it hard to concentrate on a screen.",
          "Practical subjects and anything that needs close supervision.",
          "Students who learn better with classmates around them.",
        ],
      },
      {
        heading: "Making online classes work",
        paragraphs: [
          "Check the data and device needs before you pay, ask whether recordings are available and for how long, and make sure there is a way to ask questions during or after the class. A short weekly check of notes and test marks keeps parents in the loop.",
        ],
      },
    ],
    levels: ["al", "ol"],
    subjects: ["physics", "combined-maths", "english", "ict"],
  },
];

export function getGuide(slug: string): Guide | null {
  return GUIDES.find((guide) => guide.slug === slug) ?? null;
}
