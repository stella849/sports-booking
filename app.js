// ── Supabase 설정 ──────────────────────────────────────────────
// 아래 두 값을 본인의 Supabase 프로젝트 정보로 채워주세요.
// (Supabase Dashboard > Project Settings > API 에서 확인 가능)
const SUPABASE_URL = "https://fafuzmzcbkrhbyacjjaf.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhZnV6bXpjYmtyaGJ5YWNqamFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM4NzAyOTcsImV4cCI6MjA5OTQ0NjI5N30.UvUNCJxU0AmB6V-8vh7XnLZHi-BAIXq4VRAX4-p532s";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Google Maps 설정 ────────────────────────────────────────────
// Google Cloud Console > API 및 서비스 > 사용자 인증 정보에서 발급한
// API 키를 아래에 넣어주세요. (Maps JavaScript API 활성화 필요)
// 키 제한: HTTP 리퍼러(웹사이트)에 배포 도메인과 localhost를 등록할 것.
const GOOGLE_MAPS_API_KEY = "";
// 체육센터 위치 (기본값: 서울시청 근처 — 실제 센터 좌표로 바꿔주세요)
const CENTER_LOCATION = { lat: 37.5663, lng: 126.9779 };

// ── DOM 요소 ────────────────────────────────────────────────────
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const fullNameInput = document.getElementById("full-name");
const phoneInput = document.getElementById("phone");

const signupBtn = document.getElementById("signup-btn");
const signinBtn = document.getElementById("signin-btn");

const tabSignup = document.getElementById("tab-signup");
const tabSignin = document.getElementById("tab-signin");
const signupFields = document.getElementById("signup-fields");

const authCard = document.getElementById("auth-card");
const loggedInCard = document.getElementById("logged-in-card");
const loggedInWelcome = document.getElementById("logged-in-welcome");
const loggedInEmail = document.getElementById("logged-in-email");
const loggedInLogoutBtn = document.getElementById("logged-in-logout-btn");
const deleteAccountBtn = document.getElementById("delete-account-btn");

const profileFullNameInput = document.getElementById("profile-full-name");
const profilePhoneInput = document.getElementById("profile-phone");
const profileSaveBtn = document.getElementById("profile-save-btn");

const navLoginBtn = document.getElementById("nav-login-btn");
const navLogoutBtn = document.getElementById("nav-logout-btn");
const navUserEmail = document.getElementById("nav-user-email");

const lessonsContainer = document.getElementById("lessons-container");
const loggedInPasses = document.getElementById("logged-in-passes");

const myBookingsSection = document.getElementById("my-bookings-section");
const myBookingsContainer = document.getElementById("my-bookings-container");

const mainNav = document.getElementById("main-nav");

// ── 로그인 유저 상태 ────────────────────────────────────────────
let currentUser = null;

// ── 스크롤 등장 애니메이션 ─────────────────────────────────────────
// .reveal 요소가 뷰포트에 들어오면 .is-visible을 붙여 페이드인+슬라이드업 시킨다.
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);

function observeReveal(root) {
  const scope = root || document;
  scope.querySelectorAll(".reveal:not(.is-visible)").forEach((el, index) => {
    el.style.transitionDelay = `${Math.min(index * 60, 300)}ms`;
    revealObserver.observe(el);
  });
}

// ── 상단 통계(누적 회원 등) 숫자 카운트업 애니메이션 ─────────────────
function animateStatNumbers() {
  document.querySelectorAll(".stat-number").forEach((el) => {
    const target = Number(el.dataset.target || 0);
    const duration = 1200;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased);
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  });
}

const statStrip = document.querySelector("[data-stat-strip]");
if (statStrip) {
  const statObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateStatNumbers();
          observer.disconnect();
        }
      });
    },
    { threshold: 0.4 }
  );
  statObserver.observe(statStrip);
}

// ── 네비게이션 바: 스크롤 시 그림자 추가 ─────────────────────────
window.addEventListener(
  "scroll",
  () => {
    mainNav.classList.toggle("shadow-lg", window.scrollY > 20);
  },
  { passive: true }
);

// ── 회원가입 / 로그인 탭 전환 ─────────────────────────────────────
function switchAuthMode(mode) {
  const isSignup = mode === "signup";

  signupFields.classList.toggle("hidden", !isSignup);
  signupBtn.classList.toggle("hidden", !isSignup);
  signinBtn.classList.toggle("hidden", isSignup);

  tabSignup.classList.toggle("bg-canvas", isSignup);
  tabSignup.classList.toggle("shadow-[0_4px_14px_rgb(0,0,0,0.06)]", isSignup);
  tabSignup.classList.toggle("text-ink", isSignup);
  tabSignup.classList.toggle("text-ink/40", !isSignup);

  tabSignin.classList.toggle("bg-canvas", !isSignup);
  tabSignin.classList.toggle("shadow-[0_4px_14px_rgb(0,0,0,0.06)]", !isSignup);
  tabSignin.classList.toggle("text-ink", !isSignup);
  tabSignin.classList.toggle("text-ink/40", isSignup);
}

tabSignup.addEventListener("click", () => switchAuthMode("signup"));
tabSignin.addEventListener("click", () => switchAuthMode("signin"));

// ── UI 상태 전환 ─────────────────────────────────────────────────
function setLoggedInUI(user) {
  currentUser = user;

  // 인증 폼 숨기고 로그인 완료 카드 표시
  authCard.classList.add("hidden");
  loggedInCard.classList.remove("hidden");
  loggedInWelcome.textContent = "환영합니다!";
  loggedInEmail.textContent = user.email;
  loggedInPasses.textContent = "수강 정보를 불러오는 중...";

  // 네비게이션 바 상태 전환
  navLoginBtn.classList.add("hidden");
  navLogoutBtn.classList.remove("hidden");
  navUserEmail.textContent = user.email;
  navUserEmail.classList.remove("hidden");

  myBookingsSection.classList.remove("hidden");

  fetchUserProfile(user.id);
  fetchMyBookings();
}

function setLoggedOutUI() {
  currentUser = null;

  authCard.classList.remove("hidden");
  loggedInCard.classList.add("hidden");

  navLoginBtn.classList.remove("hidden");
  navLogoutBtn.classList.add("hidden");
  navUserEmail.classList.add("hidden");
  navUserEmail.textContent = "";

  myBookingsSection.classList.add("hidden");
  myBookingsContainer.innerHTML = "";

  emailInput.value = "";
  passwordInput.value = "";
  fullNameInput.value = "";
  phoneInput.value = "";
  switchAuthMode("signup");
}

// ── 레슨 목록 조회 및 렌더링 ─────────────────────────────────────
const SPORT_LABELS = {
  badminton: { emoji: "🏸", label: "배드민턴" },
  swimming: { emoji: "🏊", label: "수영" },
};

// 종목별 카드 커버 이미지 (같은 종목 레슨이 여러 개면 번갈아가며 사용)
const SPORT_IMAGES = {
  badminton: [
    "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=75",
    "https://images.unsplash.com/photo-1521537634581-0dced2fee2ef?auto=format&fit=crop&w=900&q=75",
  ],
  swimming: [
    "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=900&q=75",
    "https://images.unsplash.com/photo-1622629797619-c100e3e67e2e?auto=format&fit=crop&w=900&q=75",
  ],
};

function renderLessons(lessons) {
  if (!lessons || lessons.length === 0) {
    lessonsContainer.innerHTML = `
      <div class="md:col-span-2 bg-canvas border border-black/5 rounded-card p-12 text-center shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
        <p class="text-ink/50 font-bold">개설된 레슨이 없습니다.</p>
      </div>
    `;
    return;
  }

  const sportImageIndex = {};

  lessonsContainer.innerHTML = lessons
    .map((lesson) => {
      const sport = SPORT_LABELS[lesson.sport_type] || { emoji: "🏅", label: lesson.sport_type };
      const images = SPORT_IMAGES[lesson.sport_type];
      let coverImage = null;
      if (images) {
        const idx = sportImageIndex[lesson.sport_type] || 0;
        coverImage = images[idx % images.length];
        sportImageIndex[lesson.sport_type] = idx + 1;
      }
      const remaining = Math.max(lesson.capacity - lesson.current_enrolled, 0);
      const scheduleText = lesson.schedule_date
        ? new Date(lesson.schedule_date).toLocaleString("ko-KR", {
            month: "long",
            day: "numeric",
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "일정 미정";
      const isFull = remaining <= 0;

      return `
        <div class="reveal group bg-canvas border border-black/5 rounded-card overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:shadow-[0_16px_50px_rgb(0,0,0,0.12)] transition">
          ${
            coverImage
              ? `<div class="relative h-48 overflow-hidden">
                  <img src="${coverImage}" alt="${sport.label}" class="w-full h-full object-cover group-hover:scale-110 transition duration-700" />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                  <span class="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center text-xl shadow">${sport.emoji}</span>
                </div>`
              : ""
          }
          <div class="p-8">
            <p class="text-xs font-bold uppercase tracking-widest text-ink/40 mb-2">${sport.label}</p>
            <h3 class="font-black text-2xl text-ink mb-3">${lesson.title}</h3>
            <div class="space-y-2 text-ink/60 font-medium">
              <p class="flex items-center gap-2"><span class="font-bold text-ink">시간</span> ${scheduleText}</p>
              <p class="flex items-center gap-2"><span class="font-bold text-ink">정원</span> ${lesson.current_enrolled} / ${lesson.capacity}명 (잔여 ${remaining}석)</p>
            </div>
            <button
              data-lesson-id="${lesson.id}"
              ${isFull ? "disabled" : ""}
              class="book-btn mt-8 w-full py-3.5 rounded-card font-extrabold transition ${
                isFull
                  ? "bg-canvasSoft text-ink/30 cursor-not-allowed"
                  : "bg-primary text-ink hover:brightness-95 hover:scale-[1.02]"
              }"
            >
              ${isFull ? "마감" : "예약하기"}
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  observeReveal(lessonsContainer);
}

async function fetchLessons() {
  const { data, error } = await supabaseClient
    .from("lessons")
    .select("*")
    .order("schedule_date", { ascending: true });

  if (error) {
    alert(`레슨 목록을 불러오지 못했습니다: ${error.message}`);
    lessonsContainer.innerHTML = `
      <div class="md:col-span-2 bg-canvas border border-black/5 rounded-card p-12 text-center shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
        <p class="text-ink/50 font-bold">레슨 목록을 불러오는 중 오류가 발생했습니다.</p>
      </div>
    `;
    return;
  }

  renderLessons(data);
}

// ── 로그인 유저의 잔여 수강 횟수 조회 ────────────────────────────
async function fetchUserProfile(userId) {
  let { data, error } = await supabaseClient
    .from("profiles")
    .select("full_name, phone, remaining_passes")
    .eq("id", userId)
    .single();

  // 탈퇴 후 재로그인 등 profiles row가 없는 경우, 수강권 10회로 자동 재생성
  if (error && error.code === "PGRST116") {
    const { error: insertError } = await supabaseClient
      .from("profiles")
      .insert({ id: userId, email: currentUser?.email, remaining_passes: 10 });

    if (insertError) {
      loggedInPasses.textContent = "수강 정보를 불러오지 못했습니다.";
      return;
    }

    alert("탈퇴 이력이 있는 계정이에요. 새 프로필로 재가입되어 수강권 10회가 지급되었습니다.");

    ({ data, error } = await supabaseClient
      .from("profiles")
      .select("full_name, phone, remaining_passes")
      .eq("id", userId)
      .single());
  }

  if (error) {
    loggedInPasses.textContent = "수강 정보를 불러오지 못했습니다.";
    return;
  }

  loggedInWelcome.textContent = data.full_name ? `환영합니다! ${data.full_name}님` : "환영합니다!";
  loggedInPasses.textContent = `안녕하세요! 남은 수강 횟수는 ${data.remaining_passes}회입니다.`;
  profileFullNameInput.value = data.full_name || "";
  profilePhoneInput.value = data.phone || "";
}

// ── 프로필 수정 ──────────────────────────────────────────────────
async function handleProfileSave() {
  if (!currentUser) return;

  const fullName = profileFullNameInput.value.trim();
  const phone = profilePhoneInput.value.trim();

  if (!fullName || !phone) {
    alert("이름과 연락처를 모두 입력해주세요.");
    return;
  }

  profileSaveBtn.disabled = true;
  profileSaveBtn.textContent = "저장 중...";

  try {
    const { error } = await supabaseClient
      .from("profiles")
      .update({ full_name: fullName, phone: phone })
      .eq("id", currentUser.id);

    if (error) {
      alert(`프로필 저장에 실패했습니다: ${error.message}`);
      return;
    }

    alert("프로필이 저장되었습니다.");
    await fetchUserProfile(currentUser.id);
  } finally {
    profileSaveBtn.disabled = false;
    profileSaveBtn.textContent = "프로필 저장";
  }
}

profileSaveBtn.addEventListener("click", handleProfileSave);

// ── 회원탈퇴 ─────────────────────────────────────────────────────
// anon key만 쓰는 클라이언트 구조상 auth.users 로그인 계정 자체는
// 지울 수 없음(service_role 키가 필요). 대신 profiles/bookings 데이터를
// 삭제하고 예약했던 레슨의 정원을 반환한 뒤 로그아웃 처리한다.
async function handleDeleteAccount() {
  if (!currentUser) return;

  const confirmed = confirm(
    "정말 탈퇴하시겠습니까?\n예약 내역과 회원 정보가 모두 삭제되며 되돌릴 수 없습니다."
  );
  if (!confirmed) return;

  deleteAccountBtn.disabled = true;
  deleteAccountBtn.textContent = "탈퇴 처리 중...";

  try {
    // 탈퇴 전, 예약했던 레슨들의 정원을 반환
    const { data: bookings } = await supabaseClient
      .from("bookings")
      .select("lesson_id, lessons(current_enrolled)")
      .eq("user_id", currentUser.id);

    if (bookings && bookings.length > 0) {
      await Promise.all(
        bookings
          .filter((booking) => booking.lessons)
          .map((booking) =>
            supabaseClient
              .from("lessons")
              .update({ current_enrolled: Math.max(booking.lessons.current_enrolled - 1, 0) })
              .eq("id", booking.lesson_id)
          )
      );
    }

    // profiles 삭제 (bookings는 FK cascade로 함께 삭제됨)
    const { error: deleteError } = await supabaseClient
      .from("profiles")
      .delete()
      .eq("id", currentUser.id);

    if (deleteError) {
      alert(`회원탈퇴에 실패했습니다: ${deleteError.message}`);
      return;
    }

    await supabaseClient.auth.signOut();
    alert("탈퇴가 완료되었습니다. 그동안 이용해주셔서 감사합니다.");
  } finally {
    deleteAccountBtn.disabled = false;
    deleteAccountBtn.textContent = "회원탈퇴";
  }
}

deleteAccountBtn.addEventListener("click", handleDeleteAccount);

// ── 내 예약 내역 조회 및 렌더링 ───────────────────────────────────
function renderMyBookings(bookings) {
  if (!bookings || bookings.length === 0) {
    myBookingsContainer.innerHTML = `
      <div class="md:col-span-2 bg-canvas border border-black/5 rounded-card p-12 text-center shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
        <p class="text-ink/50 font-bold">아직 예약된 레슨이 없습니다.</p>
      </div>
    `;
    return;
  }

  myBookingsContainer.innerHTML = bookings
    .map((booking) => {
      const lesson = booking.lessons;
      const sport = (lesson && SPORT_LABELS[lesson.sport_type]) || { emoji: "🏅", label: lesson?.sport_type || "" };
      const coverImage = lesson && SPORT_IMAGES[lesson.sport_type] ? SPORT_IMAGES[lesson.sport_type][0] : null;
      const scheduleText = lesson?.schedule_date
        ? new Date(lesson.schedule_date).toLocaleString("ko-KR", {
            month: "long",
            day: "numeric",
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "일정 미정";

      return `
        <div class="reveal group bg-canvas border border-black/5 rounded-card overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          ${
            coverImage
              ? `<div class="relative h-32 overflow-hidden">
                  <img src="${coverImage}" alt="${sport.label}" class="w-full h-full object-cover group-hover:scale-110 transition duration-700" />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                  <span class="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center text-xl shadow">${sport.emoji}</span>
                </div>`
              : ""
          }
          <div class="p-8">
            <p class="text-xs font-bold uppercase tracking-widest text-ink/40 mb-2">${sport.label}</p>
            <h3 class="font-black text-2xl text-ink mb-3">${lesson?.title || "삭제된 레슨"}</h3>
            <p class="text-ink/60 font-medium mb-8">
              <span class="font-bold text-ink">시간</span> ${scheduleText}
            </p>
            <button
              data-booking-id="${booking.id}"
              data-lesson-id="${booking.lesson_id}"
              class="cancel-btn w-full py-3.5 rounded-card bg-canvas border-2 border-ink text-ink font-extrabold hover:bg-ink hover:text-white transition"
            >
              예약 취소
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  observeReveal(myBookingsContainer);
}

async function fetchMyBookings() {
  if (!currentUser) return;

  const { data, error } = await supabaseClient
    .from("bookings")
    .select("*, lessons(*)")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    myBookingsContainer.innerHTML = `
      <div class="md:col-span-2 bg-canvas border border-black/5 rounded-card p-12 text-center shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
        <p class="text-ink/50 font-bold">예약 내역을 불러오는 중 오류가 발생했습니다.</p>
      </div>
    `;
    return;
  }

  renderMyBookings(data);
}

// ── 예약 처리 ────────────────────────────────────────────────────
async function bookLesson(lessonId, buttonEl) {
  // 가. 로그인 여부 확인
  if (!currentUser) {
    alert("로그인이 필요합니다.");
    return;
  }

  if (buttonEl) {
    buttonEl.disabled = true;
    buttonEl.textContent = "예약 처리 중...";
  }

  try {
    // 나. 남은 수강 횟수 확인 (최신 값으로 재조회)
    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("remaining_passes")
      .eq("id", currentUser.id)
      .single();

    if (profileError) {
      alert(`수강권 정보를 확인하지 못했습니다: ${profileError.message}`);
      return;
    }

    if (profile.remaining_passes < 1) {
      alert("수강권이 부족합니다.");
      return;
    }

    // 다. 레슨 정원 확인 (최신 값으로 재조회)
    const { data: lesson, error: lessonError } = await supabaseClient
      .from("lessons")
      .select("current_enrolled, capacity")
      .eq("id", lessonId)
      .single();

    if (lessonError) {
      alert(`레슨 정보를 확인하지 못했습니다: ${lessonError.message}`);
      return;
    }

    if (lesson.current_enrolled >= lesson.capacity) {
      alert("정원이 마감되었습니다.");
      return;
    }

    // 예약 기록 생성
    const { error: bookingError } = await supabaseClient
      .from("bookings")
      .insert({ user_id: currentUser.id, lesson_id: lessonId });

    if (bookingError) {
      alert(`예약에 실패했습니다: ${bookingError.message}`);
      return;
    }

    // 수강권 차감 + 레슨 정원 증가를 동시에 반영
    const [passResult, enrollResult] = await Promise.all([
      supabaseClient
        .from("profiles")
        .update({ remaining_passes: profile.remaining_passes - 1 })
        .eq("id", currentUser.id),
      supabaseClient
        .from("lessons")
        .update({ current_enrolled: lesson.current_enrolled + 1 })
        .eq("id", lessonId),
    ]);

    if (passResult.error || enrollResult.error) {
      alert("예약은 저장되었지만 일부 정보 갱신에 실패했습니다. 새로고침 후 확인해주세요.");
    } else {
      alert("예약이 완료되었습니다!");
    }

    // 화면 실시간 갱신 (새로고침 없이)
    await Promise.all([fetchLessons(), fetchUserProfile(currentUser.id), fetchMyBookings()]);
  } finally {
    if (buttonEl) {
      buttonEl.disabled = false;
      buttonEl.textContent = "예약하기";
    }
  }
}

lessonsContainer.addEventListener("click", (event) => {
  const button = event.target.closest(".book-btn");
  if (!button) return;
  bookLesson(button.dataset.lessonId, button);
});

// ── 예약 취소 ────────────────────────────────────────────────────
async function cancelBooking(bookingId, lessonId, buttonEl) {
  if (!currentUser) {
    alert("로그인이 필요합니다.");
    return;
  }

  if (buttonEl) {
    buttonEl.disabled = true;
    buttonEl.textContent = "취소 처리 중...";
  }

  try {
    // 취소 전 최신 값 조회 (수강권 복구 / 정원 반환 계산용)
    const [{ data: profile, error: profileError }, { data: lesson, error: lessonError }] = await Promise.all([
      supabaseClient.from("profiles").select("remaining_passes").eq("id", currentUser.id).single(),
      supabaseClient.from("lessons").select("current_enrolled").eq("id", lessonId).single(),
    ]);

    if (profileError || lessonError) {
      alert("예약 취소에 필요한 정보를 확인하지 못했습니다.");
      return;
    }

    // 가. 예약 기록 삭제
    const { error: deleteError } = await supabaseClient
      .from("bookings")
      .delete()
      .eq("id", bookingId)
      .eq("user_id", currentUser.id);

    if (deleteError) {
      alert(`예약 취소에 실패했습니다: ${deleteError.message}`);
      return;
    }

    // 나·다. 수강권 복구 + 레슨 정원 반환을 동시에 반영
    const [passResult, enrollResult] = await Promise.all([
      supabaseClient
        .from("profiles")
        .update({ remaining_passes: profile.remaining_passes + 1 })
        .eq("id", currentUser.id),
      supabaseClient
        .from("lessons")
        .update({ current_enrolled: Math.max(lesson.current_enrolled - 1, 0) })
        .eq("id", lessonId),
    ]);

    if (passResult.error || enrollResult.error) {
      alert("예약은 취소되었지만 일부 정보 갱신에 실패했습니다. 새로고침 후 확인해주세요.");
    } else {
      alert("예약이 취소되었습니다. 수강권이 1회 복구되었습니다.");
    }

    // 화면 실시간 갱신 (새로고침 없이)
    await Promise.all([fetchLessons(), fetchUserProfile(currentUser.id), fetchMyBookings()]);
  } finally {
    if (buttonEl) {
      buttonEl.disabled = false;
      buttonEl.textContent = "예약 취소";
    }
  }
}

myBookingsContainer.addEventListener("click", (event) => {
  const button = event.target.closest(".cancel-btn");
  if (!button) return;
  cancelBooking(button.dataset.bookingId, button.dataset.lessonId, button);
});

// ── 회원가입 ─────────────────────────────────────────────────────
async function handleSignUp() {
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const fullName = fullNameInput.value.trim();
  const phone = phoneInput.value.trim();

  if (!email || !password || !fullName || !phone) {
    alert("이름, 연락처, 이메일, 비밀번호를 모두 입력해주세요.");
    return;
  }

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone: phone,
      },
    },
  });

  if (error) {
    alert(`회원가입 실패: ${error.message}`);
    return;
  }

  alert("회원가입이 완료되었습니다! 이메일 인증이 필요할 수 있습니다.");

  if (data.session && data.user) {
    setLoggedInUI(data.user);
  }
}

// ── 로그인 ───────────────────────────────────────────────────────
async function handleSignIn() {
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    alert("이메일과 비밀번호를 입력해주세요.");
    return;
  }

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });

  if (error) {
    alert(`로그인 실패: ${error.message}`);
    return;
  }

  setLoggedInUI(data.user);
}

// ── 로그아웃 ─────────────────────────────────────────────────────
async function handleSignOut() {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert(`로그아웃 실패: ${error.message}`);
    return;
  }

  setLoggedOutUI();
}

// ── 이벤트 바인딩 ─────────────────────────────────────────────────
signupBtn.addEventListener("click", handleSignUp);
signinBtn.addEventListener("click", handleSignIn);
loggedInLogoutBtn.addEventListener("click", handleSignOut);
navLogoutBtn.addEventListener("click", handleSignOut);

// ── 오시는 길: Google Maps JavaScript API ─────────────────────────
// 키가 있으면 지도 스크립트를 동적으로 로드하고, 없으면 안내 문구를 표시한다.
function initGoogleMap() {
  const mapEl = document.getElementById("map");
  if (!mapEl) return;

  const map = new google.maps.Map(mapEl, {
    center: CENTER_LOCATION,
    zoom: 16,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
  });

  const marker = new google.maps.Marker({
    position: CENTER_LOCATION,
    map,
    title: "동네체육센터",
    animation: google.maps.Animation.DROP,
  });

  const infoWindow = new google.maps.InfoWindow({
    content:
      '<div style="font-weight:700;padding:2px 4px;">동네체육센터</div>' +
      '<div style="color:#666;padding:0 4px 2px;">수영 · 배드민턴 정규 레슨</div>',
  });
  infoWindow.open(map, marker);
  marker.addListener("click", () => infoWindow.open(map, marker));
}

function loadGoogleMaps() {
  const mapEl = document.getElementById("map");
  if (!mapEl) return;

  if (!GOOGLE_MAPS_API_KEY) {
    mapEl.innerHTML = `
      <div class="w-full h-full flex flex-col items-center justify-center gap-2 bg-canvasSoft text-center p-8">
        <p class="text-4xl">🗺️</p>
        <p class="font-bold text-ink">지도를 표시하려면 API 키가 필요합니다</p>
        <p class="text-sm text-ink/50 font-medium">app.js의 GOOGLE_MAPS_API_KEY에 Google Cloud Console에서<br />발급한 Maps JavaScript API 키를 입력해주세요.</p>
      </div>
    `;
    return;
  }

  window.initGoogleMap = initGoogleMap; // callback으로 호출되도록 전역에 노출
  const script = document.createElement("script");
  script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&callback=initGoogleMap&language=ko&region=KR`;
  script.async = true;
  script.onerror = () => {
    mapEl.innerHTML = `
      <div class="w-full h-full flex items-center justify-center bg-canvasSoft p-8">
        <p class="font-bold text-ink/50">지도를 불러오지 못했습니다. API 키와 네트워크를 확인해주세요.</p>
      </div>
    `;
  };
  document.head.appendChild(script);
}

// ── 초기 로드: 레슨 목록 + 세션 확인 ───────────────────────────────
observeReveal(); // 히어로/갤러리/CTA 등 정적 섹션의 등장 애니메이션 관찰 시작
loadGoogleMaps();
fetchLessons();

(async function initSession() {
  const { data } = await supabaseClient.auth.getSession();
  if (data.session && data.session.user) {
    setLoggedInUI(data.session.user);
  } else {
    setLoggedOutUI();
  }
})();

// 다른 탭에서 로그인/로그아웃 시에도 상태 동기화
supabaseClient.auth.onAuthStateChange((_event, session) => {
  if (session && session.user) {
    setLoggedInUI(session.user);
  } else {
    setLoggedOutUI();
  }
});
