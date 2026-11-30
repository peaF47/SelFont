document.addEventListener("DOMContentLoaded", () => {
    console.log("SelFont siap!");

    // get element
    const uploadInput = document.getElementById('png-upload');
    const hurufSelect = document.getElementById('huruf-select');
    const fileList = document.getElementById('file-list');
    const btnGenerate = document.getElementById('btn-generate');
    const btnDownload = document.getElementById('btn-download');
    
    // element alert + blink
    const alertBox = document.getElementById('custom-alert');
    const alertMessage = document.getElementById('alert-message');
    const warningText = document.getElementById('warning-text'); 

    // Variabel status
    let sudahAdaFile = false;
    let sudahDiGenerate = false;
    let sudahDiDownload = false;

    // --- FUNGSI custom alert ---
    function showCustomAlert(message) {
        alertMessage.textContent = message;
        alertBox.classList.add('show');
        setTimeout(() => {
            alertBox.classList.remove('show');
        }, 3000);
    }

    // Logika Upload file
    uploadInput.addEventListener('change', function(event) {
        const file = event.target.files[0];
        if (file) {
            if (hurufSelect.value === "") {
                showCustomAlert("Pilih huruf dulu di dropdown!");
                uploadInput.value = "";
                return;
            }
            const listItem = document.createElement('li');
            listItem.textContent = `[${hurufSelect.value}] - ${file.name}`;
            fileList.appendChild(listItem);
            
            sudahAdaFile = true;
            hurufSelect.value = "";
            uploadInput.value = "";
            // btnGenerate.disabled = false; // Dihapus agar tombol selalu bisa diklik untuk memicu alert
        }
    });

    // Logika generate .otf
    btnGenerate.addEventListener('click', () => {
        // Cek apakah sudah ada file yang diupload
        if (!sudahAdaFile) {
            showCustomAlert("Belum ada file yang terupload!");
            return; // Hentikan proses jika belum ada file
        }

        btnGenerate.textContent = "Memproses...";
        btnGenerate.disabled = true; 
        
        setTimeout(() => {
            btnGenerate.textContent = "Generate Font";
            btnGenerate.disabled = false;
            sudahDiGenerate = true;
            btnDownload.disabled = false; 
            
            warningText.classList.add('show');
            
            showCustomAlert("Font berhasil diproses! Jangan lupa download.");
        }, 1000);
    });

    // Logika download .otf
    btnDownload.addEventListener('click', () => {
        if(sudahDiGenerate) {
            showCustomAlert("File .OTF berhasil didownload.");
            sudahDiDownload = true; 
            
            warningText.classList.remove('show');
        }
    });

    // Alert tutup tab
    window.addEventListener('beforeunload', (event) => {
        if ((sudahAdaFile || sudahDiGenerate) && !sudahDiDownload) {
            event.preventDefault();
            event.returnValue = ''; 
            return '';
        }
    });
});