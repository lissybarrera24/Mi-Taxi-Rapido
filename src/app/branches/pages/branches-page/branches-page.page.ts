import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, ViewEncapsulation, inject, signal } from '@angular/core';
import { IonContent, IonHeader, IonIcon, IonTitle, IonToolbar, ToastController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { locateOutline, searchOutline } from 'ionicons/icons';
import { Geolocation } from '@capacitor/geolocation';
import * as L from 'leaflet';

interface Lugar {
  id: string;
  nombre: string;
  detalle: string;
  lat: number;
  lng: number;
  destacado: boolean;
}

const HONDURAS_CENTRO: L.LatLngTuple = [14.8, -86.6];
const HONDURAS_LIMITES: L.LatLngBoundsLiteral = [[12.9, -89.6], [16.6, -83.0]];

// Campus UNITEC Tegucigalpa (Bulevar Kennedy, Jacaleapa). CEUTEC es parte de UNITEC.
const UNITEC_TEGUCIGALPA: Lugar = {
  id: 'unitec-tegucigalpa',
  nombre: 'UNITEC – Campus Tegucigalpa',
  detalle: 'Bulevar Kennedy, Jacaleapa, frente a Residencial Honduras, Tegucigalpa',
  lat: 14.049333,
  lng: -87.173789,
  destacado: true,
};

// Sedes de CEUTEC/UNITEC: se buscan en OpenStreetMap cuando el usuario escribe "CEUTEC" o "UNITEC"
const SEDES_CEUTEC = [
  'CEUTEC El Prado, Tegucigalpa',
  'CEUTEC Centroamérica, Tegucigalpa',
  'CEUTEC San Pedro Sula',
  'CEUTEC La Ceiba',
  'UNITEC San Pedro Sula',
];

@Component({
  selector: 'app-branches-page',
  standalone: true,
  templateUrl: './branches-page.page.html',
  styleUrls: ['./branches-page.page.scss'],
  encapsulation: ViewEncapsulation.None,
  imports: [IonContent, IonHeader, IonIcon, IonTitle, IonToolbar],
})
export class BranchesPage implements AfterViewInit, OnDestroy {
  @ViewChild('mapa', { static: true }) mapaEl!: ElementRef<HTMLDivElement>;

  private readonly toastCtrl = inject(ToastController);

  readonly atajos = ['CEUTEC', 'Tegucigalpa', 'San Pedro Sula', 'La Ceiba', 'Comayagua'];
  readonly resultados = signal<Lugar[]>([]);
  readonly cargando = signal(false);
  readonly miPos = signal<{ lat: number; lng: number } | null>(null);

  private map?: L.Map;
  private capaLugares = L.layerGroup();
  private capaMia = L.layerGroup();
  private marcadores = new Map<string, L.Marker>();

  constructor() {
    addIcons({ searchOutline, locateOutline });
  }

  ngAfterViewInit(): void {
    this.map = L.map(this.mapaEl.nativeElement, {
      center: HONDURAS_CENTRO,
      zoom: 7,
      minZoom: 6,
      maxBounds: HONDURAS_LIMITES,
      maxBoundsViscosity: 0.8,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(this.map);
    this.capaLugares.addTo(this.map);
    this.capaMia.addTo(this.map);
  }

  // Ionic mantiene las pestañas en memoria: se recalcula el tamaño del mapa al volver a esta
  ionViewDidEnter(): void {
    setTimeout(() => this.map?.invalidateSize(), 150);
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  async buscar(texto: string): Promise<void> {
    const q = texto.trim();
    if (q.length < 2) {
      await this.aviso('Escribe al menos 2 letras para buscar');
      return;
    }
    this.cargando.set(true);
    try {
      let lugares = await this.consultar(q, 5);

      if (/ceutec|unitec/i.test(q)) {
        for (const sede of SEDES_CEUTEC) {
          await this.pausa(1100); // OpenStreetMap pide máximo 1 consulta por segundo
          const encontrados = await this.consultar(sede, 1);
          lugares.push(...encontrados.filter(l => /ceutec|unitec/i.test(`${l.nombre} ${l.detalle}`)));
        }
        lugares = this.sinDuplicados(lugares);
        if (!lugares.some(l => l.destacado)) lugares.unshift(UNITEC_TEGUCIGALPA);
      }

      if (lugares.length === 0) {
        this.resultados.set([]);
        this.capaLugares.clearLayers();
        await this.aviso('No encontré ese lugar en Honduras. Prueba con otro nombre.');
        return;
      }
      this.mostrar(lugares);
    } catch {
      await this.aviso('No se pudo buscar. Revisa tu conexión a internet.');
    } finally {
      this.cargando.set(false);
    }
  }

  async miUbicacion(): Promise<void> {
    this.cargando.set(true);
    try {
      try {
        let permiso = await Geolocation.checkPermissions();
        if (permiso.location !== 'granted' && permiso.coarseLocation !== 'granted') {
          permiso = await Geolocation.requestPermissions();
        }
        if (permiso.location !== 'granted' && permiso.coarseLocation !== 'granted') {
          await this.aviso('Necesito el permiso de ubicación para mostrar dónde estás.');
          return;
        }
      } catch {
        // En el navegador el permiso se pide al obtener la posición
      }

      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
      const mia = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      this.miPos.set(mia);

      this.capaMia.clearLayers();
      L.circle([mia.lat, mia.lng], { radius: pos.coords.accuracy, color: '#1a73e8', weight: 1, fillOpacity: 0.12 })
        .addTo(this.capaMia);
      L.marker([mia.lat, mia.lng], { icon: this.pin('azul') })
        .bindPopup('<strong>Tú estás aquí</strong>')
        .addTo(this.capaMia);

      if (L.latLngBounds(HONDURAS_LIMITES).contains([mia.lat, mia.lng])) {
        this.map?.setView([mia.lat, mia.lng], 15);
      } else {
        await this.aviso('Tu ubicación está fuera de Honduras, el mapa solo cubre el país.');
      }
    } catch {
      await this.aviso('No se pudo obtener tu ubicación. Activa el GPS e inténtalo de nuevo.');
    } finally {
      this.cargando.set(false);
    }
  }

  irA(lugar: Lugar): void {
    this.map?.setView([lugar.lat, lugar.lng], 16);
    this.marcadores.get(lugar.id)?.openPopup();
  }

  distancia(lugar: Lugar): string {
    const p = this.miPos();
    if (!p) return '';
    const metros = this.metros(p.lat, p.lng, lugar.lat, lugar.lng);
    return metros < 1000 ? `${Math.round(metros)} m` : `${(metros / 1000).toFixed(1)} km`;
  }

  private mostrar(lugares: Lugar[]): void {
    this.resultados.set(lugares);
    this.capaLugares.clearLayers();
    this.marcadores.clear();

    for (const l of lugares) {
      const marcador = L.marker([l.lat, l.lng], { icon: this.pin(l.destacado ? 'morado' : 'rojo') })
        .bindPopup(`<strong>${this.esc(l.nombre)}</strong><br>${this.esc(l.detalle)}`)
        .addTo(this.capaLugares);
      this.marcadores.set(l.id, marcador);
    }

    if (lugares.length === 1) {
      this.map?.setView([lugares[0].lat, lugares[0].lng], 16);
      this.marcadores.get(lugares[0].id)?.openPopup();
    } else {
      this.map?.fitBounds(L.latLngBounds(lugares.map(l => [l.lat, l.lng] as L.LatLngTuple)), {
        padding: [40, 40],
        maxZoom: 16,
      });
    }
  }

  private async consultar(texto: string, limite: number): Promise<Lugar[]> {
    const url =
      'https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=hn&accept-language=es' +
      `&limit=${limite}&q=${encodeURIComponent(texto)}`;
    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error('busqueda');
    const datos = (await respuesta.json()) as Array<{
      place_id: number;
      lat: string;
      lon: string;
      name?: string;
      display_name: string;
    }>;
    return datos.map(d => {
      const nombre = d.name || d.display_name.split(',')[0];
      return {
        id: String(d.place_id),
        nombre,
        detalle: d.display_name,
        lat: Number(d.lat),
        lng: Number(d.lon),
        destacado: /ceutec|unitec/i.test(`${nombre} ${d.display_name}`),
      };
    });
  }

  private sinDuplicados(lugares: Lugar[]): Lugar[] {
    const vistos = new Set<string>();
    return lugares.filter(l => {
      const clave = `${l.lat.toFixed(3)},${l.lng.toFixed(3)}`;
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });
  }

  private pin(color: 'rojo' | 'morado' | 'azul'): L.DivIcon {
    return L.divIcon({
      className: '',
      html: `<span class="suc-pin suc-pin-${color}"></span>`,
      iconSize: [26, 26],
      iconAnchor: [13, 26],
      popupAnchor: [0, -24],
    });
  }

  private metros(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const rad = (g: number) => (g * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private esc(texto: string): string {
    return texto.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
  }

  private pausa(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async aviso(mensaje: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message: mensaje, duration: 3000, position: 'top' });
    await toast.present();
  }
}
