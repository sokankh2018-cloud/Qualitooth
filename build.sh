# Render runs this after every upload to GitHub.
# It puts only the website files in the "public" folder, so visitors
# cannot open anything else from your GitHub.
set -e
rm -rf public
mkdir public
cp -r *.html style.css site.js images data admin public/
