const articleUrl = window.location.href;
const articleTitle = document.title;
const shareText = `${articleTitle} - DAMGO`;
const encodedUrl = encodeURIComponent(articleUrl);
const encodedTitle = encodeURIComponent(shareText);

const shareLinks = {
    x: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${articleUrl}`)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`
};

const shareStatus = document.getElementById('articleShareStatus');
const setShareStatus = (message) => {
    if (shareStatus) shareStatus.textContent = message;
};

document.querySelectorAll('[data-share-network]').forEach((link) => {
    const network = link.dataset.shareNetwork;
    if (network && shareLinks[network]) link.href = shareLinks[network];
});

const copyButton = document.getElementById('copyArticleLink');
if (copyButton) {
    copyButton.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(articleUrl);
            setShareStatus('Article link copied.');
        } catch (error) {
            const fallbackInput = document.createElement('textarea');
            fallbackInput.value = articleUrl;
            fallbackInput.setAttribute('readonly', '');
            fallbackInput.style.position = 'fixed';
            fallbackInput.style.opacity = '0';
            document.body.appendChild(fallbackInput);
            fallbackInput.select();
            document.execCommand('copy');
            fallbackInput.remove();
            setShareStatus('Article link copied.');
        }
    });
}

const nativeShareButton = document.getElementById('nativeArticleShare');
if (nativeShareButton && navigator.share) {
    nativeShareButton.hidden = false;
    nativeShareButton.addEventListener('click', async () => {
        try {
            await navigator.share({ title: articleTitle, text: shareText, url: articleUrl });
            setShareStatus('Article shared.');
        } catch (error) {
            if (error.name !== 'AbortError') setShareStatus('Sharing was not completed.');
        }
    });
}
