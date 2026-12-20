import { encodeName } from './utils.js';

export class ShareManager {
  constructor() {
    this.modal = document.getElementById('share-modal');
    this.nameInput = document.getElementById('sender-name-input');
    this.linkInput = document.getElementById('generated-link-input');
    this.copyBtn = document.getElementById('copy-link-btn');
    this.whatsappBtn = document.getElementById('whatsapp-share-btn');
    this.nativeShareBtn = document.getElementById('native-share-btn');
    this.testLinkBtn = document.getElementById('test-link-btn');
    this.closeBtn = document.getElementById('close-modal-btn');
    this.toast = document.getElementById('toast');

    this.initEvents();
  }

  initEvents() {
    if (this.nameInput) {
      this.nameInput.addEventListener('input', () => this.updateLink());
    }
    if (this.copyBtn) {
      this.copyBtn.addEventListener('click', () => this.copyLink());
    }
    if (this.whatsappBtn) {
      this.whatsappBtn.addEventListener('click', () => this.shareToWhatsApp());
    }
    if (this.nativeShareBtn) {
      this.nativeShareBtn.addEventListener('click', () => this.shareNative());
      if (!navigator.share) {
        this.nativeShareBtn.style.display = 'none';
      }
    }
    if (this.testLinkBtn) {
      this.testLinkBtn.addEventListener('click', () => {
        const link = this.getGeneratedLink();
        if (link) window.open(link, '_blank');
      });
    }
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.hide());
    }
    if (this.modal) {
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) this.hide();
      });
    }
  }

  show() {
    if (!this.modal) return;
    this.modal.classList.remove('hidden');
    requestAnimationFrame(() => {
      this.modal.classList.add('visible');
      if (this.nameInput) this.nameInput.focus();
    });
    this.updateLink();
  }

  hide() {
    if (!this.modal) return;
    this.modal.classList.remove('visible');
    setTimeout(() => this.modal.classList.add('hidden'), 300);
  }

  getGeneratedLink() {
    const rawName = this.nameInput ? this.nameInput.value.trim() : '';
    const origin = window.location.origin + window.location.pathname.replace(/\/w\/[^/]+$/, '');
    const cleanOrigin = origin.endsWith('/') ? origin.slice(0, -1) : origin;
    if (!rawName) return `${cleanOrigin}/`;
    return `${cleanOrigin}/?w=${encodeName(rawName)}`;
  }

  updateLink() {
    if (this.linkInput) this.linkInput.value = this.getGeneratedLink();
  }

  getShareText() {
    const rawName = this.nameInput ? this.nameInput.value.trim() : 'Someone';
    const link = this.getGeneratedLink();
    return `🎄✨ *${rawName} sent you a Christmas & New Year gift!* ✨❄️\n\nOpen this snowy winter night — watch the star awaken, the village glow, and Santa fly across the sky.\n\nTap to unwrap:\n👉 ${link}\n\n(Best with sound ON 🎧)`;
  }

  shareToWhatsApp() {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(this.getShareText())}`;
    window.open(url, '_blank');
  }

  async shareNative() {
    const rawName = this.nameInput ? this.nameInput.value.trim() : 'Someone';
    const link = this.getGeneratedLink();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${rawName} sent you a Christmas gift`,
          text: `${rawName} sent you a magical Christmas & New Year 2027 gift! (Best with sound on)`,
          url: link
        });
      } catch (err) {
        if (err.name !== 'AbortError') this.copyLink();
      }
    } else {
      this.copyLink();
    }
  }

  async copyLink() {
    const link = this.getGeneratedLink();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
      } else {
        this.linkInput.select();
        document.execCommand('copy');
      }
      this.showToast('Gift link copied to clipboard');
    } catch (_) {
      this.showToast('Link copied');
    }
  }

  showToast(message) {
    if (!this.toast) return;
    this.toast.textContent = message;
    this.toast.classList.add('show');
    setTimeout(() => this.toast.classList.remove('show'), 2600);
  }
}
