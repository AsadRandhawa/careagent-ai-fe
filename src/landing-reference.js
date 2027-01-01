const businesses = [
  {
    name: "Juniper & Stem",
    title: "Inside a florist’s inbox",
    hero: [
      "Do you deliver birthday flowers today?",
      "Yes! Order by 2 pm for same-day delivery. What’s your postcode?",
    ],
    chat: {
      question: "Could I pick up a birthday bouquet on Saturday at 11? My budget is $60.",
      answer:
        "We can make a seasonal bouquet for $60. What name should we put on the order? Our florist will confirm the pickup time.",
      source: "Bouquet prices and pickup hours",
      lead: "Birthday bouquet · $60",
      next: "Confirm Saturday pickup at 11 am and the name on the order.",
    },
    messenger: {
      question: "Do you do weddings in east Toronto? We need eight table arrangements in June.",
      answer:
        "Yes, we do! What’s your wedding date and venue? I’ll pass those along to our florist for a quote.",
      source: "Event services and delivery area",
      lead: "Wedding flowers · 8 arrangements",
      next: "Check the date and venue, then prepare a quote for June.",
    },
    search: {
      question: "Which florist in Leslieville offers Saturday pickup for birthday bouquets?",
      answer: "Juniper & Stem offers seasonal birthday bouquets and Saturday pickup from 10 am to 4 pm.",
      source: "Birthday flowers · Pickup hours",
      next: "List Saturday hours on the Google profile and include pickup details on the birthday bouquet page.",
    },
    review: {
      question: "The flowers were lovely. I had a little trouble finding the pickup entrance.",
      answer:
        "Thanks, Sam. We’re glad you loved the flowers. Sorry the entrance was hard to find. We’ll make the side-door directions clearer in our pickup messages.",
      next: "Add side-door directions to pickup confirmations.",
    },
  },
  {
    name: "Harbour Coffee",
    title: "Inside a café’s inbox",
    hero: [
      "Can you do breakfast for 12 on Friday?",
      "Yes, our breakfast boxes serve six. What time would you like to collect them?",
    ],
    chat: {
      question: "Can I order breakfast for 12 people for Friday morning?",
      answer:
        "Two breakfast boxes will serve 12. Order by 3 pm Thursday for Friday pickup. What time would you like them ready?",
      source: "Catering menu and cutoff times",
      lead: "Office breakfast · 12 people",
      next: "Confirm a Friday pickup time and check dietary needs.",
    },
    messenger: {
      question: "Can we reserve a corner of the café for a book club? There are eight of us.",
      answer:
        "Our back table seats eight. Which evening are you considering? I’ll ask the manager to check the calendar.",
      source: "Group seating policy",
      lead: "Book club · 8 seats",
      next: "Check the requested evening and confirm the table with the organizer.",
    },
    search: {
      question: "Which cafés near me take orders for office breakfasts?",
      answer: "Harbour Coffee offers breakfast boxes for six. Order by 3 pm for next-day pickup.",
      source: "Catering menu · Order deadlines",
      next: "Include serving sizes, order deadlines and pickup options on the café’s catering page.",
    },
    review: {
      question: "Our breakfast boxes were a hit. A label on the vegetarian one would have helped.",
      answer:
        "Thanks for the feedback, Sam. We’re glad the breakfast went down well. We’ll ask our catering team to mark the vegetarian box clearly next time.",
      next: "Add a dietary label check to the packing list.",
    },
  },
  {
    name: "Park Street Barber",
    title: "Inside a barbershop’s inbox",
    hero: [
      "Any chance of a trim after work?",
      "We’re open until 8 tonight. What time works for you? I’ll ask the team to check.",
    ],
    chat: {
      question: "Could I get a haircut and beard trim around 6 tonight? How much is that?",
      answer:
        "The cut and beard trim is $45. We’re open until 8. What’s your name so the team can check the 6 pm slot for you?",
      source: "Services, prices and evening hours",
      lead: "Cut and beard trim · $45",
      next: "Check availability at 6 pm and send the customer a confirmation.",
    },
    messenger: {
      question: "Can three of us get haircuts together before a wedding on Saturday?",
      answer:
        "We take group requests on Saturdays. When do you need to be finished? I’ll ask the barbers to check the schedule.",
      source: "Group appointment policy",
      lead: "Wedding party · 3 haircuts",
      next: "Check Saturday availability against the group’s departure time.",
    },
    search: {
      question: "Where can I get a beard trim after 6 pm near Park Street?",
      answer: "Park Street Barber offers beard trims and stays open until 8 pm on weekdays.",
      source: "Service list · Opening hours",
      next: "Keep weekday closing times consistent on the shop website and Google profile.",
    },
    review: {
      question: "Really happy with my haircut. I couldn’t tell if you take walk-ins on Saturdays.",
      answer:
        "Thanks, Sam! We’re glad you like the cut. We take Saturday walk-ins when a chair is free. We’ll add that detail to our booking page.",
      next: "Clarify the Saturday walk-in policy on the booking page.",
    },
  },
];

const channels = {
  chat: { name: "WhatsApp", action: "See the team handoff" },
  messenger: { name: "Messenger", action: "See the team handoff" },
  search: { name: "ChatGPT search", action: "See what helps visibility" },
  review: { name: "Google review", action: "Approve sample reply" },
};
const choices = document.querySelectorAll(".industries button");
const photos = document.querySelectorAll(".hero-photo");
const exchange = document.querySelector(".exchange");
const business = document.querySelector("#business");
const board = document.querySelector(".demo-board");
const options = document.querySelectorAll("[data-demo]");
const scene = document.querySelector("#demo-scene");
const action = document.querySelector("#demo-action");
const reset = document.querySelector("#demo-reset");
const trial = document.querySelector("#demo-trial");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderDemo(key) {
  const store = businesses[business.selectedIndex];
  const example = store[key];
  board.dataset.channel = key;
  document.querySelector("#demo-title").textContent = store.title;
  document.querySelector("#demo-channel").textContent = store.name;
  document.querySelector("#demo-photo").src = photos[business.selectedIndex].src;
  document.querySelector("#demo-context").textContent = channels[key].name + " · Example";
  for (const option of options) {
    const active = option.dataset.demo === key;
    option.setAttribute("aria-pressed", String(active));
    if (active) board.querySelector(".channel-mark").src = option.querySelector("img").src;
  }
  const prompt = element("div", "", "prompt");
  const response = element("div", "", "answer");
  if (key === "review") {
    prompt.append(element("strong", "Sam R.  ", "reviewer"), element("span", "★★★★☆", "stars"));
    prompt.lastChild.setAttribute("aria-label", "4 out of 5 stars");
    response.append(element("strong", "Suggested owner reply", "answer-heading"));
  } else if (key === "search") {
    response.append(element("strong", store.name, "answer-heading"));
  } else {
    response.append(element("strong", "CareAgent reply", "answer-heading"));
  }
  prompt.append(element("p", example.question));
  response.append(element("p", example.answer));
  if (example.source)
    response.append(
      element(
        "span",
        (key === "search" ? "Sample source · " : "Shop details · ") + example.source,
        "source",
      ),
    );
  scene.replaceChildren(prompt, response);
  if (action) {
    action.textContent = channels[key].action;
    action.hidden = false;
  }
  if (trial) trial.hidden = true;
  if (reset) reset.hidden = true;
}
function selectBusiness(index) {
  const changed = choices[index].getAttribute("aria-pressed") !== "true";
  business.selectedIndex = index;
  choices.forEach((choice, i) => {
    choice.setAttribute("aria-pressed", String(i === index));
    photos[i].classList.toggle("active", i === index);
    photos[i].setAttribute("aria-hidden", String(i !== index));
  });
  if (changed) {
    const [ask, reply] = businesses[index].hero;
    document.querySelector("#ask").textContent = ask;
    document.querySelector("#reply").textContent = reply;
    if (!reduced.matches) {
      [...exchange.children].forEach((bubble, i) => {
        bubble.getAnimations().forEach((animation) => animation.cancel());
        bubble.animate(
          [
            { opacity: 0, translate: "0 10px" },
            { opacity: 1, translate: "0 0" },
          ],
          { duration: 330, delay: i * 180, fill: "backwards", easing: "ease-out" },
        );
      });
    }
  }
}
choices.forEach((button, index) =>
  button.addEventListener("click", () => {
    selectBusiness(index);
    renderDemo("chat");
  }),
);
if (business) {
  business.addEventListener("change", () => {
    selectBusiness(business.selectedIndex);
    renderDemo(board?.dataset?.channel || "chat");
  });
}
options.forEach((option) => option.addEventListener("click", () => renderDemo(option.dataset.demo)));
document.querySelectorAll("[data-example],.hero a[href='#demo']").forEach((link) => {
  link.addEventListener("click", () => {
    if (link.dataset.business) selectBusiness(Number(link.dataset.business));
    renderDemo(link.dataset.example || "chat");
  });
});

if (action) {
  action.addEventListener("click", () => {
    const key = board.dataset.channel;
    const example = businesses[business.selectedIndex][key];
    const result = element("div", "", "demo-result");
    const label =
      key === "review" ? "Sample approved" : key === "search" ? "Visibility check" : "Lead for your team";
    result.append(element("strong", label, "outcome"));
    if (example.lead) result.append(element("b", example.lead));
    result.append(element("p", example.next));
    scene.append(result);
    action.hidden = true;
    if (trial) trial.hidden = false;
    if (reset) {
      reset.hidden = false;
      reset.focus({ preventScroll: true });
    }
    board.querySelector(".board-action")?.scrollIntoView({ block: "nearest" });
  });
}
if (reset) {
  reset.addEventListener("click", () => {
    renderDemo(board.dataset.channel);
    action?.focus({ preventScroll: true });
    board.scrollIntoView({ block: "nearest" });
  });
}
if (business && board && scene) {
  selectBusiness(business.selectedIndex);
  renderDemo("chat");
}
const conversations = document.querySelector("#conversations");
const replies = document.querySelector("#replies");
const cost = document.querySelector("#cost");
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function updateEstimate() {
  if (!conversations.value || !replies.value || !conversations.validity.valid || !replies.validity.valid) {
    cost.textContent = "Enter a whole number in each field to see an estimate.";
    return;
  }
  const volume = conversations.valueAsNumber * replies.valueAsNumber;
  const estimates = Array.from(document.querySelectorAll("[data-plan]"), (card) => {
    const { plan, base, allowance, rate } = card.dataset;
    const total = Number(base) + Math.max(volume - Number(allowance), 0) * Number(rate);
    return plan + " " + currency.format(total);
  });
  cost.textContent = [volume.toLocaleString("en-US") + " replies", ...estimates].join(" · ");
}

if (conversations && replies && cost) {
  conversations.addEventListener("input", updateEstimate);
  replies.addEventListener("input", updateEstimate);
  updateEstimate();
}
const menu = document.querySelector(".menu");
const navigation = document.querySelector("#main-nav");
const header = document.querySelector("header");
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("open", open);
  if (open) navigation.querySelector("a").focus({ preventScroll: true });
}
menu.addEventListener("click", () => setMenu(!navigation.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("focusin", (event) => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navigation.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
matchMedia("(max-width:920px)").addEventListener("change", () => setMenu(false));

const pricingTabs = Array.from(document.querySelectorAll("[data-pricing-tab]"));
const pricingPanels = Array.from(document.querySelectorAll("[data-pricing-panel]"));
function selectPricingTab(tab) {
  const selected = tab.dataset.pricingTab;
  pricingTabs.forEach((item) => {
    const active = item === tab;
    item.setAttribute("aria-selected", String(active));
    item.tabIndex = active ? 0 : -1;
  });
  pricingPanels.forEach((panel) => {
    panel.hidden = panel.dataset.pricingPanel !== selected;
  });
}
pricingTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectPricingTab(tab));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (index + direction + pricingTabs.length) % pricingTabs.length;
    pricingTabs[nextIndex].focus();
    selectPricingTab(pricingTabs[nextIndex]);
  });
});

const stage = document.querySelector(".photo-stage");
const pointer = matchMedia("(hover:hover) and (pointer:fine)");
function settle() {
  stage.style.removeProperty("--dx");
  stage.style.removeProperty("--dy");
}
stage.addEventListener("pointermove", (event) => {
  if (!pointer.matches || reduced.matches) return;
  const rect = stage.getBoundingClientRect();
  stage.style.setProperty("--dx", ((event.clientX - rect.left) / rect.width - 0.5) * 12 + "px");
  stage.style.setProperty("--dy", ((event.clientY - rect.top) / rect.height - 0.5) * 10 + "px");
});
stage.addEventListener("pointerleave", settle);
reduced.addEventListener("change", settle);

if ("IntersectionObserver" in window) {
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        if (!reduced.matches) target.classList.add("revealed");
        reveal.unobserve(target);
      }
    },
    { threshold: 0.12 },
  );
  document
    .querySelectorAll(".journey article,.demo-board,.split figure,.plans article")
    .forEach((item) => reveal.observe(item));
}
