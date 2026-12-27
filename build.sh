# Render runs this after every upload to GitHub.
# It puts only the website files in the "public" folder, so visitors
# cannot open anything else from your GitHub.
# Your website address. When you buy your own address, change only this line,
# for example  address="https://www.qualitooth.com"
address="https://qualitooth.onrender.com"

set -e
rm -rf public
mkdir public
cp -r *.html robots.txt sitemap.xml style.css site.js images data admin public/

# Puts the address above in the pages, for Google, Facebook and Telegram.
sed -i "s|https://qualitooth.onrender.com|$address|g" public/*.html public/robots.txt public/sitemap.xml
