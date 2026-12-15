# ✨ Meus 15 Anos — Letícia | 100% Gratuito (Sem Cartão de Crédito)

Plataforma web responsiva em tempo real desenvolvida para os convidados dos **15 Anos da Letícia** compartilharem fotos e vídeos diretamente do celular para a galeria coletiva e para o **Telão da festa**, usando apenas planos gratuitos sem precisar cadastrar cartão de crédito:

- **Login e Banco de Dados em Tempo Real:** Firebase (Plano **Spark** gratuito — usar apenas **Authentication** e **Firestore**; **não** precisa ativar o Storage do Firebase).
- **Armazenamento de Fotos e Vídeos:** Cloudinary (Plano **Free** gratuito sem cartão de crédito).
- **Hospedagem Online:** Vercel (Plano **Hobby** gratuito).

---

## Passo 1: Atualizar os arquivos no seu GitHub (`15-anos-leticia-galeria`)
1. Extraia este novo arquivo `.zip` em uma pasta no seu computador.
2. Abra seu repositório `15-anos-leticia-galeria` no GitHub, clique em **Add file > Upload files**, arraste todos os arquivos extraídos e clique em **Commit changes**.

---

## Passo 2: No Firebase (`galeria-leticia-15`) — Plano Spark Gratuito
**Ignore a aba Storage** (não faça upgrade para Blaze). Ative apenas:
1. **Authentication > Sign-in method:** ative **E-mail/senha** e **Google**.
2. **Firestore Database > Criar banco de dados:** escolha **southamerica-east1 (São Paulo)**, modo de produção, vá na aba **Regras**, cole o conteúdo de `firestore.rules` e clique em **Publicar**.
3. **Configurações do projeto (engrenagem) > Seus aplicativos > Web (`</>`):** registre o app e copie `apiKey`, `authDomain`, `projectId`, `messagingSenderId` e `appId`.

---

## Passo 3: No Cloudinary (100% Gratuito, Sem Cartão de Crédito)
1. Acesse [cloudinary.com](https://cloudinary.com) e clique em **Sign Up for Free** (pode entrar direto com sua conta Google, não pede cartão).
2. No painel inicial (**Dashboard**), copie o seu **Cloud Name** (ex: `dxyz123abc`).
3. Clique no ícone de **engrenagem (Settings)** no canto inferior esquerdo > **Upload** > role até **Upload presets** > clique em **Add upload preset**:
   - **Upload preset name:** `leticia_festa`
   - **Signing Mode:** mude de `Signed` para **`Unsigned`** (muito importante!).
   - Clique em **Save**.

---

## Passo 4: Colocar Online na Vercel (Gratuito)
1. Acesse [vercel.com](https://vercel.com), importe o repositório `15-anos-leticia-galeria`.
2. Em **Environment Variables**, adicione estas 7 variáveis:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_CLOUDINARY_CLOUD_NAME`
   - `VITE_CLOUDINARY_UPLOAD_PRESET` (valor: `leticia_festa`)
3. Clique em **Deploy**.
4. Depois de publicar, copie o link `.vercel.app` gerado e adicione-o em **Firebase > Authentication > Settings > Domínios autorizados** para o login com Google funcionar.
