import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  ViewEncapsulation,
  inject,
  signal,
} from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { locateOutline, searchOutline } from 'ionicons/icons';
import { Geolocation } from '@capacitor/geolocation';
import * as L from 'leaflet';

interface LugarSucursal {
  id: string;
  nombre: string;
  detalle: string;
  lat: number;
  lng: number;
  destacado?: boolean;
}

const HONDURAS_CENTRO: [number, number] = [14.8, -86.6];
const HONDURAS_LIMITES: [[number, number], [number, number]] = [
  [12.9, -89.6],
  [16.6, -83.0],
];

const UNITEC_TEG: LugarSucursal = {
  id: 'unitec-tegucigalpa',
  nombre: 'UNITEC - Campus Tegucigalpa',
  detalle: 'Bulevar Kennedy, Jacaleapa, Tegucigalpa',
  lat: 14.049333,
  lng: -87.173789,
  destacado: true,
};

const SEDES: string[] = [
  'CEUTEC El Prado, Tegucigalpa',
  'CEUTEC Centroamerica, Tegucigalpa',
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

  readonly atajos: string[] = [
    'CEUTEC',
    'Tegucigalpa',
    'San Pedro Sula',
    'La Ceiba',
    'Comayagua',
  ];
  readonly resultados = signal<LugarSucursal[]>([]);
  readonly cargando = signal<boolean>(false);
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

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.map);

    this.capaLugares.addTo(this.map);
    this.capaMia.addTo(this.map);
  }

  ionViewDidEnter(): void {
    setTimeout(() => this.map?.invalidateSize(), 150);
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  async buscar(texto: string): Promise<void> {
    const q = (texto || '').trim();
    if (q.length < 2) {
      await this.aviso('Escribe al menos 2 letras para buscar');
      return;
    }

    this.cargando.set(true);
    try {
      let lugares = await this.consultar(q, 5);

      if (/ceutec|unitec/i.test(q)) {
        for (const sede of SEDES) {
          await this.pausa(1100);
          const encontrados = await this.consultar(sede, 1);
          lugares = lugares.concat(
            encontrados.filter((l) => /ceutec|unitec/i.test(`${l.nombre} ${l.detalle}`))
          );
        }
        lugares = this.sinDuplicados(lugares);
        if (!lugares.some((l) => l.destacado)) {
          lugares.unshift(UNITEC_TEG);
        }
      }

      if (lugares.length === 0) {
        this.resultados.set([]);
        this.capaLugares.clearLayers();
        await this.aviso('No encontre ese lugar en Honduras.');
        return;
      }

      this.mostrar(lugares);
    } catch {
      await this.aviso('No se pudo buscar. Revisa tu conexion.');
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
          await this.aviso('Necesito permiso de ubicacion.');
          return;
        }
      } catch {
        // En web puede no requerir permiso nativo previo
      }

      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
      });

      const mia = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      this.miPos.set(mia);
      this.capaMia.clearLayers();

      L.circle([mia.lat, mia.lng], {
        radius: pos.coords.accuracy,
        color: '#1a73e8',
        weight: 1,
        fillOpacity: 0.12,
      }).addTo(this.capaMia);

      L.marker([mia.lat, mia.lng], { icon: this.pin('azul') })
        .bindPopup('<strong>Tu estas aqui</strong>')
        .addTo(this.capaMia);

      if (L.latLngBounds(HONDURAS_LIMITES).contains([mia.lat, mia.lng])) {
        this.map?.setView([mia.lat, mia.lng], 15);
      } else {
        await this.aviso('Tu ubicacion esta fuera de Honduras.');
      }
    } catch {
      await this.aviso('No se pudo obtener tu ubicacion. Activa el GPS.');
    } finally {
      this.cargando.set(false);
    }
  }

  irA(lugar: LugarSucursal): void {
    this.map?.setView([lugar.lat, lugar.lng], 16);
    this.marcadores.get(lugar.id)?.openPopup();
  }

  distancia(lugar: LugarSucursal): string {
    const p = this.miPos();
    if (!p) return '';
    const metros = this.metros(p.lat, p.lng, lugar.lat, lugar.lng);
    return metros < 1000
      ? `${Math.round(metros)} m`
      : `${(metros / 1000).toFixed(1)} km`;
  }

  private mostrar(lugares: LugarSucursal[]): void {
    this.resultados.set(lugares);
    this.capaLugares.clearLayers();
    this.marcadores.clear();

    for (const l of lugares) {
      const m = L.marker([l.lat, l.lng], {
        icon: this.pin(l.destacado ? 'morado' : 'rojo'),
      })
        .bindPopup(`<strong>${this.esc(l.nombre)}</strong><br>${this.esc(l.detalle)}`)
        .addTo(this.capaLugares);
      this.marcadores.set(l.id, m);
    }

    if (lugares.length === 1) {
      this.map?.setView([lugares[0].lat, lugares[0].lng], 16);
      this.marcadores.get(lugares[0].id)?.openPopup();
    } else if (this.map) {
      this.map.fitBounds(
        L.latLngBounds(lugares.map((a) => [a.lat, a.lng] as [number, number])),
        { padding: [40, 40], maxZoom: 16 }
      );
    }
  }

  private async consultar(texto: string, limite: number): Promise<LugarSucursal[]> {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=hn&accept-language=es&limit=${limite}&q=${encodeURIComponent(texto)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('busqueda');
    const datos = await res.json();

    return datos.map((d: any) => {
      const nombre = d.name || String(d.display_name || '').split(',')[0];
      const detalle = String(d.display_name || '');
      return {
        id: String(d.place_id),
        nombre,
        detalle,
        lat: Number(d.lat),
        lng: Number(d.lon),
        destacado: /ceutec|unitec/i.test(`${nombre} ${detalle}`),
      };
    });
  }

  private sinDuplicados(lugares: LugarSucursal[]): LugarSucursal[] {
    const vistos = new Set<string>();
    return lugares.filter((l) => {
      const k = `${l.lat.toFixed(3)},${l.lng.toFixed(3)}`;
      if (vistos.has(k)) return false;
      vistos.add(k);
      return true;
    });
  }

  private pin(color: string): L.DivIcon {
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
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private esc(t: unknown): string {
    return String(t)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private pausa(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }

  private async aviso(mensaje: string): Promise<void> {
    const t = await this.toastCtrl.create({
      message: mensaje,
      duration: 3000,
      position: 'top',
    });
    await t.present();
  }
}
