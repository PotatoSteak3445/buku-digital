// Online quiz storage and owner authentication. Database policies enforce
// permissions; the owner check here only controls what the interface displays.
'use strict';
const QuizCloud = (() => {
  const config = window.QUIZ_CLOUD_CONFIG || {};
  let client = null;

  function isConfigured() {
    return Boolean(config.projectUrl && config.publishableKey && window.supabase?.createClient);
  }

  function isOwnerConfigured() {
    return isConfigured() && /^[0-9a-f-]{36}$/i.test(config.ownerUserId || '');
  }

  function getClient() {
    if (!isConfigured()) throw new Error('Koneksi kuis online belum dikonfigurasi.');
    if (!client) {
      client = window.supabase.createClient(config.projectUrl, config.publishableKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
        global: {
          // The shared bank is small; always ask Supabase for the latest copy.
          fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
        },
      });
    }
    return client;
  }

  async function loadQuestions() {
    const { data, error } = await getClient()
      .from('quiz_bank')
      .select('questions')
      .eq('id', 1)
      .maybeSingle();
    if (error) throw new Error(`Kuis online tidak dapat dimuat: ${error.message}`);
    return data ? QuizStore.validate(data.questions) : null;
  }

  async function getOwnerSession() {
    if (!isOwnerConfigured()) return null;
    const { data, error } = await getClient().auth.getSession();
    if (error) throw new Error(`Status masuk tidak dapat diperiksa: ${error.message}`);
    return data.session?.user.id === config.ownerUserId ? data.session : null;
  }

  async function signIn(email, password) {
    if (!isOwnerConfigured()) throw new Error('Pengaturan login pengelola belum lengkap.');
    const { data, error } = await getClient().auth.signInWithPassword({ email, password });
    if (error) throw new Error(`Gagal masuk: ${error.message}`);
    if (data.user.id !== config.ownerUserId) {
      await getClient().auth.signOut();
      throw new Error('Akun ini tidak memiliki akses sebagai pengelola kuis.');
    }
    return data.session;
  }

  async function signOut() {
    if (!isConfigured()) return;
    const { error } = await getClient().auth.signOut();
    if (error) throw new Error(`Gagal keluar: ${error.message}`);
  }

  async function saveQuestions(questions) {
    const session = await getOwnerSession();
    if (!session) throw new Error('Masuk dengan akun pengelola sebelum menyimpan soal.');
    const validated = QuizStore.validate(questions);
    const { error } = await getClient().from('quiz_bank').upsert({
      id: 1,
      questions: validated,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(`Soal belum tersimpan: ${error.message}`);
    return validated;
  }

  return {
    isConfigured,
    isOwnerConfigured,
    loadQuestions,
    getOwnerSession,
    signIn,
    signOut,
    saveQuestions,
  };
})();
