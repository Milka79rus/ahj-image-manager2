export default class ImageManager {
  constructor() {
    this.dropZone = document.getElementById('drop-zone');
    this.fileInput = document.getElementById('file-input');
    this.gallery = document.getElementById('gallery');
  }

  init() {
    this.registerEvents();
    this.loadImages();
  }

  async loadImages() {
    try {
      const response = await fetch('http://localhost:7070/?method=allFiles');
      const files = await response.json();
      this.gallery.innerHTML = '';
      files.forEach((file) => {
        this.renderPreview(file.path, file.id);
      });
    } catch (error) {
      // Ошибку сети при загрузке картинок просто игнорируем,
      // чтобы не ломать поток выполнения
    }
  }

  registerEvents() {
    this.dropZone.addEventListener('click', () => this.fileInput.click());

    this.fileInput.addEventListener('change', (e) => {
      this.handleFiles(e.target.files);
      e.target.value = '';
    });

    this.dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.dropZone.classList.add('drag-over');
    });

    this.dropZone.addEventListener('dragleave', () => {
      this.dropZone.classList.remove('drag-over');
    });

    this.dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      this.dropZone.classList.remove('drag-over');
      this.handleFiles(e.dataTransfer.files);
    });

    this.gallery.addEventListener('click', async (e) => {
      if (e.target.classList.contains('image-delete-btn')) {
        const wrapper = e.target.closest('.image-wrapper');
        const { id } = wrapper.dataset;
        try {
          await fetch(`http://localhost:7070/?method=deleteFile&id=${id}`);
          wrapper.remove();
        } catch (err) {
          // Если файл не удалился, ничего не делаем,
          // так как UI уже может быть неактуален
        }
      }
    });
  }

  handleFiles(files) {
    Array.from(files).forEach(async (file) => {
      // Если файл не картинка — просто прерываем выполнение без алертов
      if (!file.type.startsWith('image/')) return;

      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await fetch('http://localhost:7070/?method=createFile', {
          method: 'POST',
          body: formData,
        });
        const data = await response.json();
        this.renderPreview(data.path, data.id);
      } catch (err) {
        // Ошибка загрузки игнорируется
      }
    });
  }

  renderPreview(path, id) {
    const wrapper = document.createElement('div');
    wrapper.classList.add('image-wrapper');
    wrapper.dataset.id = id;

    const img = document.createElement('img');
    img.src = `http://localhost:7070${path}`;

    const deleteBtn = document.createElement('div');
    deleteBtn.classList.add('image-delete-btn');
    deleteBtn.innerHTML = '&#10006;';

    wrapper.appendChild(img);
    wrapper.appendChild(deleteBtn);
    this.gallery.appendChild(wrapper);
  }
}
