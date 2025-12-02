
const YOUTUBE_API_KEY = "AIzaSyArAYOW5_BhzhFoBHxHPOdkTytvgV5GCEM"; 
const API_URL_SEARCH = "https://www.googleapis.com/youtube/v3/search";
const API_URL_CHANNELS = "https://www.googleapis.com/youtube/v3/channels";


const defaultQuery = "National Geo Animals"; 
const maxResults = 50; 
const defaultVideoDuration = 'long'; 
const defaultSortOrder = 'viewCount'; 
const defaultRegionCode = 'ID'; 


const videoListElement = document.getElementById('video-list');
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const homeButton = document.getElementById('home-button'); 


const filterDate = document.getElementById('filter-date');
const filterOrder = document.getElementById('filter-order');
const filterType = document.getElementById('filter-type');
const filterDuration = document.getElementById('filter-duration');
const resetFiltersButton = document.getElementById('reset-filters');


function calculatePublishedAfter(interval) {
    const now = new Date();
    let date = null;
    if (interval === 'hour') date = new Date(now.getTime() - (60 * 60 * 1000));
    else if (interval === 'today') date = new Date(now.getTime() - (24 * 60 * 60 * 1000));
    else if (interval === 'week') date = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
    else if (interval === 'month') date = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    else if (interval === 'year') date = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    
    return date ? date.toISOString() : null;
}

function showLoading() {
    videoListElement.innerHTML = `
        <div class="col-12 text-center" id="loading-spinner">
            <div class="spinner-border text-danger" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mt-2 text-muted">Memuat video...</p>
        </div>
    `;
}

function createVideoCard(video) {
    const channelAvatarId = `avatar-${video.snippet.channelId}`;
    const videoId = video.id.videoId;
    const title = video.snippet.title;
    const channelTitle = video.snippet.channelTitle;
    const thumbnailUrl = video.snippet.thumbnails.high.url;

    if (!videoId) return '';

    return `
        <div class="col" data-channel-id="${video.snippet.channelId}">
            <a href="https://www.youtube.com/watch?v=${videoId}" target="_blank" 
               class="text-decoration-none text-dark d-block card-minimal">
                <div class="card card-minimal">
                    <img src="${thumbnailUrl}" class="card-img-top video-thumbnail" alt="${title}">
                    <div class="card-body p-0 pt-2">
                        <div class="d-flex align-items-start">
                            <img id="${channelAvatarId}" src="https://via.placeholder.com/36x36?text=C" 
                                 class="channel-avatar me-2 flex-shrink-0" width="36" height="36" alt="${channelTitle}">
                            <div>
                                <h6 class="card-title fw-bolder mb-1 lh-sm">${title}</h6>
                                <p class="card-text text-muted small mb-0">${channelTitle}</p>
                                <p class="card-text text-secondary small">
                                    Buka di YouTube
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </a>
        </div>
    `;
}

async function fetchChannelAvatars(channelIds) {
    if (channelIds.length === 0) return;

    const uniqueChannelIds = [...new Set(channelIds)].slice(0, 50);
    const channelIdString = uniqueChannelIds.join(',');

    const url = `${API_URL_CHANNELS}?key=${YOUTUBE_API_KEY}&id=${channelIdString}&part=snippet`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        
        data.items.forEach(channel => {
            const channelId = channel.id;
            const avatarUrl = channel.snippet.thumbnails.medium.url || channel.snippet.thumbnails.default.url; 
            
            const avatarElement = document.getElementById(`avatar-${channelId}`);
            if (avatarElement) {
                avatarElement.src = avatarUrl;
            }
        });

    } catch (error) {
        console.error("Gagal mengambil avatar channel:", error);
    }
}


function parseCustomQuery(input) {
    const parts = input.split('=', 2); 
    
   
    if (parts.length < 2 || parts[1].trim() === '') {
        return {
            query: input.trim() || defaultQuery,
            type: filterType.value // Ambil tipe saat ini dari dropdown
        };
    }
    
    const typeKey = parts[0].trim().toLowerCase();
    const queryValue = parts[1].trim();
    
    
    if (typeKey === 'channel' || typeKey === 'video' || typeKey === 'playlist' || typeKey === 'all') {
        return {
            query: queryValue,
            type: typeKey
        };
    }
    
   
    return {
        query: input.trim(),
        type: filterType.value
    };
}



async function fetchVideos(query, type) { 
    showLoading();

    const order = filterOrder.value;
    const videoDuration = filterDuration.value; 
    const publishedAfter = calculatePublishedAfter(filterDate.value);
    
    const safeSearchMode = 'moderate'; 
    
    let typeForApi = type; 
    
    if (type === 'all') {
         typeForApi = 'video,channel,playlist'; 
    }

    let fullUrl = `${API_URL_SEARCH}?key=${YOUTUBE_API_KEY}&q=${query}&part=snippet&maxResults=${maxResults}&safeSearch=${safeSearchMode}&videoDimension=any`;

    
    fullUrl += `&order=${order}`;
    fullUrl += `&type=${typeForApi}`;
    fullUrl += `&regionCode=${defaultRegionCode}`; 
    
    
    if (typeForApi.includes('video') && videoDuration !== 'any') {
         fullUrl += `&videoDuration=${videoDuration}`;
    }

    if (publishedAfter) {
        fullUrl += `&publishedAfter=${publishedAfter}`;
    }

    try {
        const response = await fetch(fullUrl);
        
        if (!response.ok) {
            throw new Error(`Error API: ${response.status}. Mohon cek kuota harian anda.`);
        }
        
        const data = await response.json();
        
        videoListElement.innerHTML = ''; 

        if (data.items && data.items.length > 0) {
            let htmlContent = '';
            const channelIdsToFetch = [];
            
            
            if (typeForApi.includes('video')) {
                data.items.forEach(item => {
                    if (item.id.kind === 'youtube#video') {
                        htmlContent += createVideoCard(item);
                        channelIdsToFetch.push(item.snippet.channelId);
                    }
                });

                if (htmlContent === '') {
                     htmlContent = `<p class="col-12 text-center text-danger">Tidak ditemukan video yang cocok. Coba ubah filter atau kueri.</p>`;
                }
            } else {
                 
                 htmlContent = `<div class="col-12"><div class="alert alert-info text-center">Mode pencarian **${type.toUpperCase()}** aktif. Ditemukan ${data.items.length} hasil. Ubah Jenis ke 'Video' untuk melihat kartu video yang lebih detail.</div></div>`;
            }

            videoListElement.innerHTML = htmlContent;
            
            if (channelIdsToFetch.length > 0) {
                fetchChannelAvatars(channelIdsToFetch);
            }

        } else {
            videoListElement.innerHTML = '<p class="col-12 text-center text-danger">Tidak ditemukan hasil untuk kueri ini.</p>';
        }

    } catch (error) {
        console.error("Gagal mengambil data dari YouTube API:", error);
        videoListElement.innerHTML = `<p class="col-12 text-center text-danger">Terjadi kesalahan saat memuat data: **${error.message}**</p>`;
    }
}

// --- FUNGSI EKSEKUSI PENCARIAN (Diperbarui) ---
const executeSearch = () => {
    const rawInput = searchInput.value.trim();
    
    let queryToUse;
    let typeToUse = filterType.value; // Ambil nilai default dari dropdown
    
    if (rawInput) {
        // Parsing input kustom: channel=fatih arridho
        const parsed = parseCustomQuery(rawInput);
        queryToUse = parsed.query;
        typeToUse = parsed.type;
        
        // Sinkronkan dropdown dengan hasil parsing kueri (jika menggunakan channel= atau sejenisnya)
        filterType.value = typeToUse; 
    } else {
        // Jika input kosong, gunakan query default dan tipe dari dropdown
        queryToUse = defaultQuery;
    }
    
    // Panggil fungsi utama dengan query dan tipe yang sudah diolah
    fetchVideos(queryToUse, typeToUse);
}


// --- EVENT LISTENER ---

searchForm.addEventListener('submit', function(event) {
    event.preventDefault(); 
    executeSearch();
});

// Tangani Perubahan Filter
filterDate.addEventListener('change', executeSearch);
filterOrder.addEventListener('change', executeSearch);
filterType.addEventListener('change', executeSearch);
filterDuration.addEventListener('change', executeSearch);

// Tangani Reset Filter
resetFiltersButton.addEventListener('click', () => {
    filterDate.value = 'any';
    filterOrder.value = defaultSortOrder; 
    filterType.value = 'video';
    filterDuration.value = defaultVideoDuration; 
    searchInput.value = ''; 
    executeSearch(); 
});

// Tangani Tombol Beranda
homeButton.addEventListener('click', (event) => {
    event.preventDefault(); 
    filterDate.value = 'any';
    filterOrder.value = defaultSortOrder; 
    filterType.value = 'video'; 
    filterDuration.value = defaultVideoDuration; 
    searchInput.value = ''; 
    executeSearch(); 
});


// Muat Video Default Saat Halaman Dimuat
document.addEventListener('DOMContentLoaded', () => {
    filterOrder.value = defaultSortOrder; 
    filterDuration.value = defaultVideoDuration; 
    filterType.value = 'video'; 
    executeSearch(); 
});