# Ручная публикация в GitHub (если агент не смог сделать push)

Репозиторий уже создан: https://github.com/iStepKz/buh.bekenova

На машине, где вы вошли в GitHub как **iStepKz**:

```bash
git clone https://github.com/iStepKz/buh.bekenova.git
cd tax-accounting-kz
# Скопируйте сюда содержимое готового сайта (все файлы из папки tax-accounting-kz)
# либо распакуйте buh.bekenova-site.zip в корень клона

git add -A
git commit -m "Initial premium static site"
git push -u origin main
```

Затем: **Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save**.

Черновик URL: https://iStepKz.github.io/buh.bekenova/

**Важно:** для коммерческого сайта услуг предпочтительнее [Cloudflare Pages](https://pages.cloudflare.com/) или [Netlify](https://www.netlify.com/) (см. README) — GitHub Pages по ToS не для online business.
