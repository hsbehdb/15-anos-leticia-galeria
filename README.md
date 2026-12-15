# ✨ Meus 15 Anos — Letícia | Plataforma Interativa de Fotos e Vídeos

Plataforma web responsiva em tempo real desenvolvida para os convidados dos **15 Anos da Letícia** compartilharem fotos e vídeos diretamente do celular para a galeria coletiva e para o **Telão da festa**.

---

## 🚀 Como Subir no GitHub e Colocar Online (Vercel)

### Passo 1: Subir os arquivos para o GitHub
1. Extraia este arquivo `.zip` em uma pasta no seu computador.
2. Acesse [github.com](https://github.com) e clique em **New repository** (Novo repositório).
3. Dê o nome `15-anos-leticia-galeria` e clique em **Create repository**.
4. Na tela seguinte, clique em **uploading an existing file** e arraste **todos os arquivos e pastas** extraídos do ZIP (incluindo `package.json`, `index.html`, `src/`, `firestore.rules`, `storage.rules`, etc.).
5. Clique em **Commit changes**.

---

### Passo 2: Configurar o Firebase (Banco de Dados, Login e Armazenamento)
1. Acesse [console.firebase.google.com](https://console.firebase.google.com) e abra seu projeto (ou crie um novo gratuito).
2. Ative **Authentication (Autenticação)** → **Sign-in method** → ative **E-mail/senha** e **Google**.
3. Ative **Firestore Database** → Criar banco de dados → cole o conteúdo do arquivo `firestore.rules` na aba **Regras**.
4. Ative **Storage** → Vamos começar → cole o conteúdo do arquivo `storage.rules` na aba **Regras**.
5. Vá em **Configurações do Projeto** (ícone de engrenagem) → **Seus aplicativos** → clique em **Web (`</>`)** para obter as chaves `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId` e `appId`.

---

### Passo 3: Publicar Online na Vercel (Gratuito)
1. Acesse [vercel.com](https://vercel.com), entre com sua conta do GitHub e clique em **Add New... → Project**.
2. Importe o repositório `15-anos-leticia-galeria`.
3. Antes de clicar em **Deploy**, abra a seção **Environment Variables** e adicione as 6 variáveis do seu Firebase:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
4. Clique em **Deploy**!
5. Após a publicação, copie o domínio gerado (ex: `15-anos-leticia-galeria.vercel.app`) e adicione-o em **Firebase → Authentication → Settings → Authorized domains** para que o login com Google funcione perfeitamente.

---

## 👑 Acesso Administrativo
Os e-mails **`gustavogoulartsantos.0310@gmail.com`** e **`fabiolagoulart.odonto@gmail.com`** são reconhecidos automaticamente como **Administradores** ao fazer login (liberando o botão `painel adm` e os botões `postar` / `excluir`).
