# ✨ Meus 15 Anos — Letícia | Edição Alta Capacidade (1.000+ Fotos e 200 Vídeos)

## O que mudou nesta versão (v2.2.0)
- **Paginação em tempo real no Firestore** (`limit(36)` + botão **Carregar mais lembranças**), evitando estourar o limite de leituras diárias quando a galeria enche.
- **Capas JPG estáticas para vídeos (`MediaThumb.jsx`)** na grade, no Painel ADM e no modo Mosaico do Telão — zero consumo de vídeo ao rolar a página.
- **Vídeos otimizados em 720p MP4** na reprodução (Lightbox e Telão) com fallback automático para o arquivo original.
- **Compressão de fotos mais leve no navegador** (`1600px`, qualidade `0.80`) e limite padrão de vídeo ajustável no painel (`20s` / `25MB`).
- **Exportação ZIP em lotes** (100 fotos ou 20 vídeos por arquivo) para não travar a memória do navegador.

## Como atualizar no GitHub e na Vercel
1. Extraia este arquivo `.zip` em uma pasta no seu computador.
2. Abra o repositório `hsbehdb/15-anos-leticia-galeria` no GitHub e clique em **Add file > Upload files**.
3. Arraste a pasta **`src`** extraída para a área de upload e clique em **Commit changes**.
4. A Vercel publicará automaticamente em `15-anos-leticia-galeria.vercel.app` em cerca de 1 minuto.
