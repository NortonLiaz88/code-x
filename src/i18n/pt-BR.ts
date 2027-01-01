// Every text the MVP 1 screens, the learning path, the lesson screens, the
// lesson result and the progress in Conta show. Keys are grouped by screen;
// `common` holds what several screens share.
const ptBR = {
  common: {
    continue: 'Continuar',
    back: 'Voltar',
    cancel: 'Cancelar',
    tryAgain: 'Tentar de novo',
    showPassword: 'Mostrar senha',
    hidePassword: 'Esconder senha',
    // Under every field where a new password is chosen.
    passwordRule: 'Pelo menos 6 caracteres e um número.',
    error: 'Erro',
    noConnection: 'Sem conexão',
    connectionError: 'Erro de conexão com servidor',
    serverError: 'Erro interno no servidor',
    somethingWrong: 'Algo deu errado.',
    email: 'Email',
    password: 'Senha',
    loading: 'Carregando',
  },
  validation: {
    required: 'Esse campo é obrigatório.',
    invalidEmail: 'Email inválido.',
    choose: 'Escolha uma opção.',
    passwordMin: 'A senha deve ter pelo menos 6 caracteres.',
    passwordMax: 'A senha deve ter até 32 caracteres.',
    passwordNumber: 'A senha deve ter pelo menos um número.',
    usernameMin: 'Use pelo menos 3 caracteres.',
    usernameMax: 'Use até 32 caracteres.',
    usernameChars: 'Use só letras, números, ponto, hífen ou _.',
    phone: 'Use só números, de 8 a 15 dígitos.',
    maxChars: 'Use até {{max}} caracteres.',
    passwordsDiffer: 'As senhas não são iguais.',
    repeatPassword: 'Repita a nova senha.',
  },
  tabs: {
    home: 'Início',
    chat: 'Tutor',
    account: 'Conta',
  },
  // Logi is the tutor mascot; the app is called CodeXLogi.
  logi: {
    label: 'Logi, o tutor do CodeXLogi',
    gladLabel: 'Logi, o tutor do CodeXLogi, sorrindo',
  },
  onboarding: {
    greeting: 'Olá! Eu sou o Logi.',
    title: 'CodeXLogi',
    subtitle: 'Aprenda a programar, no seu ritmo e aonde quiser.',
    start: 'Começar',
    haveAccount: 'Já tenho uma conta',
    testLogin: 'Entrar como aluno de teste',
    // Marks the test sign-in, which only dev and beta builds show.
    beta: 'BETA',
  },
  login: {
    // No emoji and no gendered word, so it fits every student.
    title: 'Que bom te ver de novo',
    subtitle: 'Entre com seu email e sua senha.',
    submit: 'Entrar',
    noAccount: 'Ainda não tem conta?',
    createAccount: 'Criar conta',
    forgotPassword: 'Esqueci minha senha',
    invalidCredentials: 'Email ou senha não conferem.',
    failedTitle: 'Não deu para entrar',
    sessionEndedTitle: 'Entre de novo',
    sessionEnded: 'Sua sessão terminou. Seu progresso está guardado.',
  },
  // Google, GitHub and Facebook.
  socialLogin: {
    continueWith: 'Continuar com o {{provider}}',
    opensBrowser: 'Abre o navegador.',
    orSignIn: 'Ou entre sem senha',
    signUp: 'Crie a conta sem senha',
    orEmail: 'Ou preencha seus dados',
    waiting: 'Entrando…',
    stoppedTitle: 'Você não entrou',
    cancelled: 'A entrada foi cancelada. Nada mudou na sua conta.',
    failed: 'Não deu para entrar. Tente de novo ou use seu email e sua senha.',
    expired: 'O tempo para entrar acabou. Comece de novo.',
    noBrowser: 'Não foi possível abrir o navegador deste celular.',
    existsTitle: 'Você já tem uma conta',
    existsPassword:
      'O email {{email}} já tem uma conta no CodeXLogi. Digite a senha dela uma vez. Depois disso, o {{provider}} também abre essa conta.',
    existsOther:
      'O email {{email}} já tem uma conta no CodeXLogi. Ela abre com: {{providers}}.',
    wrongPassword: 'A senha não confere.',
    signUpQuestion: 'Falta pouco. Confira seus dados.',
    signUpNoPassword: 'Você vai entrar com o {{provider}}, sem senha.',
  },
  signUp: {
    step: 'Passo {{step}} de {{total}}',
    username: 'Nome de usuário',
    phone: 'Celular (opcional)',
    adult: 'Tenho 18 anos ou mais',
    adultRequired:
      'O CodeXLogi é para quem tem 18 anos ou mais. Marque se você tem.',
    consent: 'Li e aceito a política de privacidade',
    readPolicy: 'Ler a política de privacidade',
    consentRequired: 'Para criar a conta, aceite a política de privacidade.',
    motivation: 'Sua motivação',
    motivationHint: 'Até {{max}} caracteres.',
    create: 'Criar conta',
    createFailed: 'Não foi possível criar a conta.',
    accountExists: 'Conta já existe',
    accountExistsMessage: 'Alguns dados já estão em uso.',
    checkData: 'Confira os dados',
    checkDataMessage: 'Alguns campos precisam de ajuste.',
    questions: {
      account: 'Vamos criar sua conta.',
      language: 'Qual linguagem de programação você quer aprender?',
      knowledge: 'Quanto você já sabe de programação?',
      interests: 'Quais tópicos te interessam? Pode escolher mais de um.',
      motivation: 'Por que você quer aprender a programar? Se preferir, pule.',
    },
    knowledge: {
      NOVICE: 'Nunca programei',
      BEGINNER: 'Entendo a lógica',
      MIDDLE: 'Já fiz alguns programas simples',
      PROFICIENT: 'Já programo com confiança',
    },
    interests: {
      ALGORITHMS: 'Algoritmos',
      CONDITIONAL: 'Condicionais',
      LOOPS: 'Laços de repetição',
      VARIABLES: 'Variáveis',
    },
  },
  passwordReset: {
    forgotTitle: 'Esqueceu a senha?',
    forgotIntro:
      'Digite o email da sua conta. Vamos enviar um link para você criar uma nova senha.',
    sent: 'Se este email tiver uma conta, enviamos um link para redefinir a senha.',
    sentHint:
      'Abra o link do email neste celular para criar uma nova senha. O link vale por 30 minutos.',
    sendLink: 'Enviar link',
    backToLogin: 'Voltar para o login',
    requestFailed: 'Não foi possível pedir o link.',
    checkEmail: 'Confira o email',
    checkPassword: 'Confira a senha',
    newTitle: 'Crie uma nova senha',
    newPassword: 'Nova senha',
    repeatPassword: 'Repita a nova senha',
    save: 'Salvar nova senha',
    saved: 'Senha alterada',
    savedHint: 'Entre com a nova senha.',
    saveFailed: 'Não foi possível alterar a senha.',
    expiredTitle: 'Link expirado',
    expired: 'Este link de redefinição é inválido ou expirou. Peça um novo.',
    expiredHint: 'Cada link vale por 30 minutos e funciona uma vez só.',
    requestNew: 'Pedir um novo link',
  },
  // Crash reports, usage data and notices (docs/firebase.md). Each hint is
  // literal: what is sent, then what never is.
  monitoring: {
    title: 'Dados e avisos',
    footnote:
      'Tudo isto fica desligado até você ligar. Vale só neste celular. Ao desligar, o app para de enviar e apaga o que ainda não foi enviado.',
    crashReports: 'Enviar avisos de falha',
    crashReportsHint:
      'Quando o app falha, envia ao Google Firebase: que erro foi e em que parte do código, a versão do app, o modelo do celular, a versão do Android, a memória e o espaço livres, e um código aleatório desta instalação. Nunca envia seu nome, seu email nem o que você escreveu. Ligar ou desligar vale por completo depois de fechar e abrir o app.',
    usageData: 'Enviar dados de uso',
    usageDataHint:
      'Envia ao Google Firebase: que uma lição foi aberta ou terminada, com o tipo, o assunto e a linguagem dela, que uma conversa com o tutor começou, a versão do app, o modelo do celular, a versão do Android, o idioma, o país, o fuso horário e um código aleatório desta instalação. Nunca envia suas respostas nem suas conversas.',
    notifications: 'Receber avisos do CodeXLogi',
    notificationsHint:
      'Poucos avisos, sem som e sem vibração, sobre novidades e manutenção do app. Para isso o Google Firebase recebe um código aleatório desta instalação, a versão do app, a versão do Android, o idioma, o país e o fuso horário.',
    notificationsRefused:
      'O Android não deixou o CodeXLogi mostrar avisos. Para permitir: abra as Configurações do celular, toque em Apps, em CodeXLogi e em Notificações. Depois ligue esta opção de novo.',
    switchFailed: 'Não deu para ligar. A opção continua desligada.',
  },
  privacy: {
    title: 'Política de privacidade',
    version: 'Versão de {{version}}.',
    section: 'Privacidade',
    note: 'Seus dados são seus: leia como usamos, baixe uma cópia ou apague tudo.',
    policy: 'Política de privacidade',
    export: 'Baixar meus dados',
    exportTitle: 'Meus dados do CodeXLogi',
    exportConfirmTitle: 'Baixar seus dados?',
    exportConfirmMessage:
      'Vamos juntar seu perfil, suas respostas e suas conversas com o tutor em um arquivo. Depois você escolhe onde salvar ou com quem compartilhar.',
    exportConfirm: 'Baixar',
    signOut: 'Sair da conta',
    signOutTitle: 'Sair da conta?',
    signOutMessage: 'Para voltar, entre de novo na sua conta.',
    signOutConfirm: 'Sair',
    delete: 'Apagar minha conta',
    deleteTitle: 'Apagar sua conta?',
    deleteMessage:
      'Isso apaga sua conta, suas respostas, seu progresso e suas conversas com o tutor. Não dá para desfazer.',
    deleteConfirm: 'Apagar conta',
    loadFailed: 'Não foi possível carregar a política de privacidade.',
    exportFailed: 'Não foi possível baixar seus dados.',
    deleteFailed: 'Não foi possível apagar a conta.',
  },
  chat: {
    // Until the tutor names the subject, the header just says Chat.
    title: 'Chat',
    greeting: 'Olá! Eu sou o seu tutor de programação. Escreva a sua dúvida.',
    placeholder: 'Escreva sua dúvida',
    send: 'Enviar',
    resend: 'Enviar de novo',
    waiting: 'Aguardando conexão para enviar',
    // Under a question that didn't go out, beside the button to resend it.
    notSent: 'Não foi enviada',
    // What a screen reader hears when that happens.
    notSentSpoken:
      'Sua mensagem não foi enviada. Para tentar de novo, use o botão Enviar de novo.',
    // The same, when the API says why.
    failedSpoken: '{{reason}} Para tentar de novo, use o botão Enviar de novo.',
    tooLongTitle: 'A pergunta está muito longa',
    tooLong:
      'O máximo são {{max}} caracteres, e a sua tem {{count}}. O texto continua no campo, para você encurtar.',
    // Who wrote a message, for a screen reader: the tutor's have no name.
    yourMessage: 'Você: {{text}}',
    // Read aloud once the whole answer has arrived.
    spokenAnswer: 'O tutor respondeu: {{text}}',
    report: {
      button: 'Reportar resposta',
      title: 'Reportar esta resposta?',
      message:
        'Escolha o que houve. A equipe do CodeXLogi vai revisar a resposta.',
      offensive: 'Ofensiva ou inadequada',
      wrong: 'Errada ou confusa',
      other: 'Outro problema',
      sent: 'Obrigado. Vamos revisar esta resposta.',
      failed: 'Não foi possível enviar o report.',
    },
    offline:
      'Sem conexão. Pode continuar perguntando: as perguntas são enviadas quando a conexão voltar.',
    answering: 'O tutor está respondendo…',
    // From 10 questions left in the day, so the end is no surprise.
    questionsLeft: 'Você ainda pode fazer {{count}} perguntas hoje.',
    lastQuestion: 'Você ainda pode fazer 1 pergunta hoje.',
    noQuestionsLeft:
      'Você já fez todas as perguntas de hoje. Amanhã você pode fazer mais.',
    history: 'Conversas anteriores',
    jumpToLatest: 'Ir para a mensagem mais recente',
    newConversation: 'Nova conversa',
    newConversationTitle: 'Começar uma conversa nova?',
    newConversationMessage:
      'A conversa atual fica salva no histórico, no botão do relógio.',
    newConversationDraft: 'O texto que você está escrevendo será apagado.',
    newConversationConfirm: 'Começar',
    codeBlock: 'Bloco de código',
    // The same five choices open every new chat, so the tutor is predictable.
    scenario: {
      pick: 'O que você quer fazer?',
      concept: {
        label: 'Entender um conceito',
        prompt:
          'Qual conceito você quer entender? Escreva o nome ou escolha um abaixo.',
      },
      read_code: {
        label: 'Entender um código',
        prompt: 'Cole o código que você quer entender.',
      },
      fix_error: {
        label: 'Resolver um erro',
        prompt: 'Cole o código e a mensagem de erro que apareceu.',
      },
      plan: {
        label: 'Planejar um exercício',
        prompt: 'Cole o enunciado do exercício.',
      },
      practice: {
        label: 'Praticar',
        prompt:
          'Sobre qual assunto você quer praticar? Escreva o nome ou escolha um abaixo.',
      },
    },
    subject: {
      pick: 'Com qual agente você quer estudar?',
      open: 'Abrir conversa com {{subject}}',
      fundamentals: {
        label: 'Fundamentos',
        hint: 'Variáveis, condições, laços e funções',
        prompt: 'Sou o agente de Fundamentos. O que você quer fazer?',
        starter1: 'Variáveis',
        starter2: 'Laços de repetição',
        starter3: 'Funções',
      },
      data_structures: {
        label: 'Estruturas de dados',
        hint: 'Listas, pilhas, filas, árvores e grafos',
        prompt: 'Sou o agente de Estruturas de dados. O que você quer fazer?',
        starter1: 'Listas',
        starter2: 'Pilhas e filas',
        starter3: 'Árvores',
      },
      algorithms: {
        label: 'Algoritmos',
        hint: 'Busca, ordenação e complexidade',
        prompt: 'Sou o agente de Algoritmos. O que você quer fazer?',
        starter1: 'Busca binária',
        starter2: 'Ordenação',
        starter3: 'Complexidade (Big O)',
      },
      recursion_dp: {
        label: 'Recursão e programação dinâmica',
        hint: 'Recursão, memoização e tabelas',
        prompt:
          'Sou o agente de Recursão e programação dinâmica. O que você quer fazer?',
        starter1: 'Recursão',
        starter2: 'Memoização',
        starter3: 'Programação dinâmica',
      },
    },
    code: {
      title: 'Código',
      copy: 'Copiar',
      copyAll: 'Copiar código',
      copied: 'Copiado',
      open: 'Abrir',
      close: 'Fechar',
    },
  },
  chatHistory: {
    title: 'Conversas',
    loading: 'Carregando conversas…',
    loadFailed: 'Não foi possível carregar as conversas.',
    empty: 'Você ainda não conversou com o tutor.',
  },
  // Conta > Configurações > Trocar email: two steps, and a code that the
  // API sends to the current email.
  emailChange: {
    title: 'Trocar email',
    // Under "Trocar email" in Configurações.
    current: 'Email atual: {{email}}',
    stepEmail: 'Passo 1 de 2: novo email',
    stepCode: 'Passo 2 de 2: código',
    intro: 'Digite o novo email da sua conta.',
    whereCodeGoes:
      'Vamos enviar um código para o seu email atual, {{email}}. Depois, você digita o código aqui.',
    whereCodeGoesNoEmail:
      'Vamos enviar um código para o seu email atual. Depois, você digita o código aqui.',
    newEmail: 'Novo email',
    sendCode: 'Enviar código',
    sent: 'Enviamos um código de 6 números para {{sentTo}}.',
    whatCodeDoes:
      'Digite o código aqui para trocar o email da conta para {{email}}.',
    // date-fns format: the hour on the phone's clock.
    timeFormat: 'HH:mm',
    validUntil: 'O código vale até {{time}}.',
    code: 'Código',
    codeHint: 'Os 6 números que estão no email.',
    codeFormat: 'O código tem 6 números.',
    confirm: 'Trocar email',
    resend: 'Enviar outro código',
    resent: 'Enviamos outro código',
    resentHint:
      'O código anterior não vale mais. O novo código vale até {{time}}.',
    changeNewEmail: 'Mudar o novo email',
    codeNotSent: 'O código não foi enviado',
    notChanged: 'Não foi possível trocar o email',
    noAccess:
      'Não consegue mais abrir o email atual? Escreva para {{support}}.',
    changed: 'Email trocado',
    changedHint:
      'O email da conta agora é {{email}}. Use esse email para entrar.',
  },
  account: {
    title: 'Conta',
    editTitle: 'Configurações',
    edit: 'Editar',
    editLabel: 'Editar a conta',
    preferences: 'Preferências',
    settings: 'Configurações',
    settingsHint: 'Sons, vibração, animações, dados e senha',
    since: 'Desde {{date}}',
    // date-fns format for the sign-up date.
    dateFormat: "dd 'de' MMMM yyyy",
    personalData: 'Dados da conta',
    username: 'Nome de usuário',
    confirmPassword: 'Repita a nova senha',
    changePassword: 'Trocar senha',
    currentPassword: 'Senha atual',
    // An account that opens with Google, GitHub or Facebook only.
    noPassword: 'Sua conta não tem senha. Ela abre com: {{providers}}.',
    noPasswordHow:
      'Se quiser uma senha, enviamos um link para {{email}}. Saia da conta no app antes de abrir o link.',
    noPasswordAfter:
      'Depois, entre com seu email e a nova senha. Na próxima vez que você usar {{providers}}, o app pede essa senha uma vez.',
    newPassword: 'Nova senha',
    saved: 'Conta salva',
    saveChanges: 'Salvar alterações',
    savePassword: 'Salvar nova senha',
    saveFailed: 'Não deu para salvar. Tente de novo.',
    checkFields: 'Confira os campos',
    accessibility: 'Acessibilidade',
    soundEffects: 'Efeitos sonoros',
    soundEffectsHint: 'Sons baixos em mensagens e respostas.',
    haptics: 'Resposta tátil',
    hapticsHint: 'Vibração leve em mensagens e respostas.',
    animations: 'Animações',
    animationsHint: 'Movimentos suaves nas telas e no chat.',
    switchFailed: 'Não deu para salvar. A opção voltou como estava.',
    switchesSaveOnTap: 'Cada opção é salva assim que você toca nela.',
    // MVP 2: the student's course and what they have done, in numbers
    // with their unit. A cell is a number over what it counts.
    course: 'Curso',
    // "Python · Nível iniciante"
    courseName: '{{language}} · {{level}}',
    courseHint: 'Abre as lições na aba Início.',
    courseEmpty: 'Este curso ainda não tem lições.',
    courseNone: 'Você ainda não tem um curso.',
    courseNoneHint: 'Escolha um curso na aba Início.',
    courseLoading: 'Carregando o curso…',
    courseFailed: 'Não foi possível carregar o curso.',
    progress: 'Progresso',
    progressLoading: 'Carregando o progresso…',
    progressFailed: 'Não foi possível carregar o progresso.',
    progressStale:
      'Não foi possível atualizar o progresso. Ele pode estar desatualizado.',
    daysThisMonth: 'de estudo em {{month}}',
    daysTotal: 'de estudo no total',
    diamondsEarnedOne: 'ganho nas lições',
    diamondsEarnedMany: 'ganhos nas lições',
    xpName: 'pontos de experiência',
  },
  // "Relatar um problema": in Conta, in a lesson's header and under a
  // message that something didn't load. Vitor is the person who runs CodeXLogi.
  report: {
    title: 'Relatar um problema',
    help: 'Ajuda',
    rowHint: 'Conte ao Vitor o que não funcionou.',
    intro:
      'Conte o que aconteceu. Quem lê é o Vitor, a pessoa que cuida do CodeXLogi.',
    lessonAttached: 'A lição em que você estava vai junto com o relato.',
    kindTitle: 'O que aconteceu?',
    kinds: {
      app_broken: 'O app parou ou não funciona',
      lesson_error: 'Uma lição tem um erro',
      unclear: 'Não entendi o que fazer',
      other: 'Outro problema',
    },
    kindHints: {
      app_broken: 'O app fechou, travou ou um botão não fez nada.',
      lesson_error: 'A pergunta, o código ou a resposta está errada.',
      unclear: 'Uma tela ou uma lição não ficou clara.',
      other: 'Escreva no campo abaixo o que aconteceu.',
    },
    chooseKind: 'Escolha o que aconteceu.',
    text: 'Explique com suas palavras',
    textOptional: 'Explique com suas palavras (opcional)',
    textHint: 'Até {{max}} caracteres. Você escreveu {{used}}.',
    textNeeded: 'Escreva o que aconteceu.',
    goesTitle: 'O que vai junto com o relato',
    goes: {
      screen: 'Tela: {{screen}}',
      lesson: 'Lição: {{id}}, versão {{version}}',
      lessonNamed: 'Lição: {{name}}',
      app: 'Versão do app: {{version}}',
      android: 'Versão do Android: {{version}}',
      model: 'Modelo do celular: {{model}}',
      account: 'Sua conta, para o Vitor saber de quem é o relato.',
    },
    screens: {
      account: 'Conta',
      lesson: 'Lição',
      lesson_not_loaded: 'Lição que não abriu',
      path_not_loaded: 'Início, que não carregou',
      courses_not_loaded: 'Cursos, que não carregou',
    },
    notSent:
      'Não vai junto: foto da tela, conversa com o tutor, nem resposta que você deu em uma lição.',
    send: 'Enviar relato',
    sentTitle: 'Relato enviado',
    sentNumber: 'O número do seu relato é {{id}}.',
    sentBody:
      'O Vitor lê todos os relatos. Ele pode responder no email da sua conta. Não há prazo para a resposta.',
    failedTitle: 'O relato não foi enviado',
    failed:
      'O que você escolheu e escreveu continua nesta tela. Toque em "Enviar relato" para tentar de novo.',
    offline:
      'Sem conexão com a internet. O que você escolheu e escreveu continua nesta tela. Quando a internet voltar, toque em "Enviar relato".',
  },
  // Amounts with their unit, wherever they show. Two keys per plural,
  // like the path's.
  amount: {
    daysOne: '{{count}} dia',
    daysMany: '{{count}} dias',
    xp: '{{count}} XP',
  },
  // After a right answer (MVP 2): what the lesson earned and where to go.
  result: {
    title: 'Lição {{number}} concluída',
    // When the app doesn't know the lesson's place in the course.
    titleNoNumber: 'Lição concluída',
    right: 'Sua resposta está certa.',
    earned: 'Você ganhou',
    xpName: 'Pontos de experiência',
    // In the place of "Você ganhou", when the lesson earned nothing.
    doneBefore:
      'Você já tinha concluído esta lição. Diamantes e XP são ganhos uma vez por lição.',
    answerShown:
      'A resposta desta lição já tinha sido mostrada. Por isso ela não dá diamantes nem XP.',
    nothingEarned: 'Esta lição não dá diamantes nem XP desta vez.',
    spokenEarned: 'Você ganhou {{diamonds}} e {{xp}}.',
    studyDays: 'Dias de estudo',
    todayCounts: 'Hoje conta como dia de estudo',
    inMonth: '{{days}} em {{month}}',
    inTotal: '{{days}} no total',
    saved: 'Seu progresso está salvo. Você pode parar por aqui.',
    savedCourseDone:
      'Seu progresso está salvo. Você concluiu as lições deste curso.',
    next: 'Ir para a lição {{number}}',
    backToLessons: 'Voltar para as lições',
  },
  // The learning path (MVP 2): the Início tab. i18next's plurals need
  // Intl.PluralRules, which Hermes lacks, so each plural has two keys.
  path: {
    title: 'Início',
    changeCourse: 'Trocar de curso',
    level: {
      beginner: 'Nível iniciante',
      intermediate: 'Nível intermediário',
      advanced: 'Nível avançado',
    },
    loading: 'Carregando a trilha…',
    loadFailed: 'Não foi possível carregar a trilha.',
    // Over a path that is already on screen, which stays.
    refreshFailed:
      'Não foi possível atualizar a trilha. Ela pode estar desatualizada.',
    noCourse: 'Você ainda não tem um curso.',
    chooseCourse: 'Escolher um curso',
    progressOne: '{{finished}} de {{total}} lição concluída',
    progressMany: '{{finished}} de {{total}} lições concluídas',
    sectionOne: '{{finished}} de {{total}} concluída',
    sectionMany: '{{finished}} de {{total}} concluídas',
    diamondsOne: '{{count}} diamante',
    diamondsMany: '{{count}} diamantes',
    lesson: 'Lição {{number}}',
    current: 'Lição atual',
    start: 'Começar a lição {{number}}',
    state: {
      done: 'Concluída',
      open: 'Aberta',
      locked: 'Bloqueada',
    },
    opensAfter: 'abre depois da lição {{number}}',
    kind: {
      multiple_choice: 'Múltipla escolha',
      code_completion_exercise: 'Completar o código',
      code_organization: 'Ordenar o código',
      explanation: 'Explicação',
    },
    openHint: 'Abre a lição.',
    redoHint: 'Abre a lição para fazer de novo.',
    allDone: 'Você concluiu as lições deste curso.',
    allDoneBody: 'Você pode refazer uma lição ou escolher outro curso.',
    // Also on the result of a course's last lesson: what lessons don't do.
    nextStep:
      'O próximo passo é escrever programas inteiros, em um computador e com um professor. O tutor pode ajudar a planejar.',
    // One line above the lessons while any of them is a draft.
    drafts:
      'Estas lições são rascunhos. Um professor ainda vai revisar cada uma.',
    empty: {
      title: 'Este curso ainda não tem lições',
      body: 'Quando houver, elas aparecem aqui. Você pode escolher outro curso.',
      tutor:
        'Enquanto isso, você pode tirar dúvidas de {{language}} com o tutor.',
      talk: 'Conversar com o tutor',
    },
  },
  // "Trocar de curso": a course is a language at a level.
  courses: {
    title: 'Trocar de curso',
    language: 'Linguagem',
    level: 'Nível',
    ready: 'Lições prontas',
    notReady: 'Ainda sem lições. O tutor já ajuda.',
    // A level without lessons of a language that has some.
    levelNotReady: 'Ainda sem lições',
    levels: {
      beginner: {
        name: 'Iniciante',
        // What the first units teach. Change it when more of them open.
        topics: 'Os primeiros passos: mostrar na tela, valores e variáveis',
      },
      intermediate: {
        name: 'Intermediário',
        topics: 'Objetos, recursão e estruturas de dados',
      },
      advanced: {
        name: 'Avançado',
        topics: 'Complexidade, padrões e código funcional',
      },
    },
    kept: 'Seu progresso em cada curso fica guardado. Você pode voltar quando quiser.',
    use: 'Usar este curso',
    loading: 'Carregando os cursos…',
    loadFailed: 'Não foi possível carregar os cursos.',
    changeFailed: 'Não foi possível trocar de curso.',
    changeFailedBody:
      'Sua escolha continua aqui. Toque em Usar este curso para tentar de novo.',
  },
  // Lessons (MVP 2): multiple choice and code completion.
  lesson: {
    title: 'Lição',
    // Beside the topic, for a lesson no teacher has reviewed yet.
    draft: 'Rascunho',
    loading: 'Carregando a lição…',
    loadFailed: 'Não foi possível carregar a lição.',
    unavailable: 'Este tipo de lição ainda não está disponível no app.',
    // The team took the lesson out while it was open.
    gone: 'Esta lição saiu do curso. O que você já fez continua guardado.',
    backToLessons: 'Voltar para as lições',
    send: 'Enviar resposta',
    // Beside Send, once the API lets the student ask for the answer.
    seeAnswer: 'Ver a resposta certa',
    code: 'Código da lição',
    // Read aloud in place of the ---- that marks the gap in the code.
    gap: 'espaço para completar',
    choice: {
      instruction: 'Escolha uma opção.',
    },
    // "What does this code show?": each option is a small screen.
    output: {
      instruction: 'Escolha a tela certa.',
      // How a screen reader says one: "Tela com: passou, depois fim".
      option: 'Tela com: {{output}}',
      nextLine: ', depois ',
      emptyLine: 'uma linha vazia',
    },
    completion: {
      instruction: 'Toque nas palavras, em ordem, para completar o código.',
      answer: 'Sua resposta',
      empty: 'Nenhuma palavra ainda.',
      // The dashed box that shows where the next word goes.
      next: 'A próxima palavra entra aqui.',
      bank: 'Palavras',
      clear: 'Limpar resposta',
      placeHint: 'Coloca esta palavra na resposta.',
      returnHint: 'Tira esta palavra da resposta.',
      placedLabel: '{{word}}, palavra {{position}} de {{total}} da resposta',
      usedLabel: '{{word}}, já está na resposta',
      placed: '{{word}} entrou na resposta. Resposta: {{answer}}',
      returned: '{{word}} saiu da resposta. Resposta: {{answer}}',
      returnedEmpty: '{{word}} saiu da resposta. A resposta está vazia.',
      cleared: 'A resposta está vazia.',
    },
    // "Explain first": a few short steps to read before the questions.
    steps: {
      // Also read aloud when a step opens, with the step's title.
      step: 'Passo {{step}} de {{total}}',
      code: 'Exemplo de código',
      output: 'O programa mostra',
      error: 'O programa para com este erro',
      variables: 'Valores depois deste código',
      // How a screen reader says a row of that table: "i vale 2".
      variable: '{{name}} vale {{value}}',
      back: 'Voltar um passo',
      toQuestions: 'Ir às perguntas',
      readFailedTitle: 'Não foi possível continuar.',
      readFailed: 'Toque em {{button}} para tentar de novo.',
    },
    // Code ordering: lines that go up and down with two buttons each.
    ordering: {
      instruction: 'Toque nas setas para subir ou descer cada linha.',
      answer: 'Sua resposta',
      reset: 'Voltar à ordem inicial',
      list: 'Linhas do código, na ordem da sua resposta',
      // How a screen reader says a line: "Linha 2 de 4: print numero".
      line: 'Linha {{position}} de {{total}}: {{line}}',
      indented: '{{line}}, com recuo',
      indentedMany: '{{line}}, com {{levels}} recuos',
      up: 'Subir a linha {{position}}: {{line}}',
      down: 'Descer a linha {{position}}: {{line}}',
      // Written in the row of the line that just moved.
      movedMark: 'Linha movida',
      moved: 'Linha movida para a posição {{position}} de {{total}}.',
      wasReset: 'As linhas voltaram para a ordem inicial.',
      // One line of the right answer, when it is read aloud.
      spokenLine: 'Linha {{position}}: {{line}}',
    },
    result: {
      correct: 'Resposta certa.',
      correctBody: 'Toque em Continuar.',
      // After a wrong answer: calm, and never the word "errado".
      notYet: 'Ainda não está certo.',
      notYetBody:
        'Você pode mudar sua resposta e enviar de novo. Tentar de novo não tira pontos.',
      notYetScreen:
        'Você pode escolher outra tela e enviar de novo. Tentar de novo não tira pontos.',
      hint: 'Dica: {{hint}}',
      sendFailedTitle: 'Não foi possível enviar sua resposta.',
      sendFailed:
        'Ela continua aqui. Toque em Enviar resposta para tentar de novo.',
      // Read aloud the first time the second button appears.
      canSeeAnswer: 'Se quiser, toque em Ver a resposta certa.',
      // After the student asked to see the answer.
      shown: 'Esta é a resposta certa.',
      shownBody: 'Leia com calma e toque em Continuar.',
      revealFailedTitle: 'Não foi possível mostrar a resposta certa.',
      revealFailed:
        'Sua resposta continua aqui. Toque em Ver a resposta certa para tentar de novo.',
    },
    // The topic agent says why a wrong answer is wrong.
    explanation: {
      label: 'Explicação do agente {{agent}}',
      spoken: '{{agent}} explica: {{text}}',
    },
    // How a screen reader says a word of code that is only symbols.
    symbols: {
      assign: 'igual',
      equal: 'igual igual',
      notEqual: 'diferente',
      less: 'menor que',
      greater: 'maior que',
      lessOrEqual: 'menor ou igual',
      greaterOrEqual: 'maior ou igual',
      plus: 'mais',
      minus: 'menos',
      asterisk: 'asterisco',
      doubleAsterisk: 'dois asteriscos',
      slash: 'barra',
      percent: 'porcento',
      colon: 'dois pontos',
      semicolon: 'ponto e vírgula',
      comma: 'vírgula',
      openBracket: 'abre colchete',
      closeBracket: 'fecha colchete',
    },
  },
  // The topic of a lesson, which the API sends in English.
  topics: {
    // The units of the course map.
    'On the Screen': 'Mostrar na tela',
    'Values and Operations': 'Valores e operações',
    Variables: 'Variáveis',
    'Variables and Data Types': 'Variáveis e Tipos de Dados',
    'Control Structures': 'Estruturas de Controle',
    'Functions and Methods': 'Funções e Métodos',
    'Basic Input/Output': 'Entrada/Saída Básica',
    'Error Handling': 'Tratamento de Erros',
    'Arrays and Lists': 'Arrays e Listas',
    'Object-Oriented Programming (OOP)':
      'Programação Orientada a Objetos (POO)',
    Recursion: 'Recursão',
    'Data Structures': 'Estruturas de Dados',
    'Memory Management': 'Gerenciamento de Memória',
    'Concurrency and Multithreading': 'Concorrência e Multithreading',
    'Networking Basics': 'Noções Básicas de Redes',
    'Design Patterns': 'Padrões de Projeto',
    'Algorithm Complexity and Big O Notation':
      'Complexidade de Algoritmos e Notação Big O',
    'Advanced Data Structures': 'Estruturas de Dados Avançadas',
    'Functional Programming': 'Programação Funcional',
    'Compiler Theory': 'Teoria de Compiladores',
    'Parallel Computing': 'Computação Paralela',
  },
};

export default ptBR;
