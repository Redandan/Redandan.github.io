document.querySelector('.button').addEventListener('click', function(event) {
            event.preventDefault();
            window.location.reload();
        });
        // 檢測網路狀態
        window.addEventListener('online', function() {
            window.location.reload();
        });
        
        // 定期檢查網路狀態
        setInterval(function() {
            if (navigator.onLine) {
                window.location.reload();
            }
        }, 5000);
