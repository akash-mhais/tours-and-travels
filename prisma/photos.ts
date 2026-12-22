/**
 * Photographs for the seeded places.
 *
 * Every photo here is from Wikimedia Commons under a licence that allows
 * commercial reuse with attribution (CC BY / CC BY-SA) or is public domain.
 * Each was looked at before being added, so that it shows the place it is
 * filed under. The credit, licence and source page are stored with the photo
 * and shown on the site — keep them together when changing a photo.
 *
 * The files themselves are in `public/photos` (1280 px wide copies), so the
 * site does not depend on Wikimedia's servers to show them.
 */
export type SeedPhoto = { url: string; alt: string; credit: string; license: string; sourceUrl: string };

export const DESTINATION_PHOTOS: Record<string, SeedPhoto[]> = {
  "shirdi": [
    {
      "url": "/photos/shirdi-1.jpg",
      "alt": "The illuminated golden spire of the Sai Baba Samadhi Mandir in Shirdi at night",
      "credit": "Thurlapati",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Shiridi2.jpg"
    }
  ],
  "dwarkamai-chavadi": [
    {
      "url": "/photos/dwarkamai-chavadi-1.jpg",
      "alt": "The Chavadi in Shirdi, where Sai Baba slept on alternate nights",
      "credit": "कृष्ण कान्त शर्मा",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Chawadi_in_Shirdi.jpg"
    }
  ],
  "lendi-baug-gurusthan": [
    {
      "url": "/photos/lendi-baug-gurusthan-1.jpg",
      "alt": "The Gurusthan shrine in Shirdi",
      "credit": "Ngiridhargopal",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Gurusthan.JPG"
    }
  ],
  "shani-shingnapur": [
    {
      "url": "/photos/shani-shingnapur-1.jpg",
      "alt": "The Shree Shanidev temple at Shani Shingnapur",
      "credit": "Shivashanky",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Shree_Shanidev_Temple,_Shani_Shingnapur.jpg"
    }
  ],
  "trimbakeshwar": [
    {
      "url": "/photos/trimbakeshwar-1.jpg",
      "alt": "The black-stone Trimbakeshwar temple near Nashik",
      "credit": "Abhideo21",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Trimbakeshwar_Temple-Nashik-Maharashtra-1.jpg"
    }
  ],
  "nashik": [
    {
      "url": "/photos/nashik-1.jpg",
      "alt": "The Godavari river at Gandhi Talav in Nashik",
      "credit": "MayurFreelancer",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Gandhi_Talav_Godavari_Nashik_Maharashtra.jpg"
    }
  ],
  "panchavati": [
    {
      "url": "/photos/panchavati-1.jpg",
      "alt": "The Kalaram temple in Panchavati, Nashik",
      "credit": "Pradeep717",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Kalaram_Temple_Nashik_Corner_View.jpg"
    },
    {
      "url": "/photos/panchavati-2.jpg",
      "alt": "Ram Ghat on the Godavari in Nashik",
      "credit": "World8115",
      "license": "CC BY-SA 3.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Ram_Ghat,_Nashik,_Maharashtra.jpg"
    }
  ],
  "saptashrungi-gad": [
    {
      "url": "/photos/saptashrungi-gad-1.jpg",
      "alt": "The Saptashrungi Devi temple built into the cliff at Vani",
      "credit": "AmitUdeshi",
      "license": "CC BY-SA 3.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Goddess_Saptashrungi_Devi_Temple1.jpg"
    }
  ],
  "bhandardara": [
    {
      "url": "/photos/bhandardara-1.jpg",
      "alt": "Lakeside tents at Bhandardara",
      "credit": "Sunitnishar19",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Bhandardara.jpg"
    },
    {
      "url": "/photos/bhandardara-2.jpg",
      "alt": "A waterfall at Bhandardara in the monsoon",
      "credit": "Adwait",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Bhandardara_Waterfall.jpg"
    }
  ],
  "ellora-caves": [
    {
      "url": "/photos/ellora-caves-1.jpg",
      "alt": "The Kailasa temple at Ellora seen from above",
      "credit": "Ms Sarah Welch",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Kailasa_temple_overview,_Ellora.jpg"
    },
    {
      "url": "/photos/ellora-caves-2.jpg",
      "alt": "Cave 16, the Kailasa temple, at Ellora",
      "credit": "Shishirdasika",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Ellora_Cave_16_Kailasa_Temple.jpg"
    }
  ],
  "grishneshwar": [
    {
      "url": "/photos/grishneshwar-1.jpg",
      "alt": "The carved red-stone Grishneshwar temple",
      "credit": "Rashmi.parab",
      "license": "CC BY-SA 3.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Grishneshwar_temple_in_Aurangabad_district.jpg"
    }
  ],
  "daulatabad-fort": [
    {
      "url": "/photos/daulatabad-fort-1.jpg",
      "alt": "Daulatabad Fort on its hilltop",
      "credit": "Lakshmeesha BS",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Daulatabad_Fort_Aurangabad.jpg"
    }
  ],
  "bibi-ka-maqbara": [
    {
      "url": "/photos/bibi-ka-maqbara-1.jpg",
      "alt": "Bibi Ka Maqbara at sunset",
      "credit": "Pranaysahu26",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Bibi_Ka_Maqbara_-_The_Taj_Of_Deccan.jpg"
    }
  ],
  "chhatrapati-sambhajinagar": [
    {
      "url": "/photos/chhatrapati-sambhajinagar-1.jpg",
      "alt": "Bhadkal Gate in Chhatrapati Sambhajinagar",
      "credit": "Nefirious",
      "license": "Public domain",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Bhadkal_Gate.JPG"
    }
  ],
  "ajanta-caves": [
    {
      "url": "/photos/ajanta-caves-1.jpg",
      "alt": "The horseshoe cliff of the Ajanta Caves",
      "credit": "Vyacheslav Argenberg",
      "license": "CC BY 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Ajanta_Caves,_India,_Panoramic_view_of_Ajanta_basalt_cliffs_and_caves.jpg"
    },
    {
      "url": "/photos/ajanta-caves-2.jpg",
      "alt": "The pillared chaitya hall of Cave 26 at Ajanta",
      "credit": "Dey.sandip",
      "license": "CC BY-SA 3.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Cave_26,_Ajanta.jpg"
    }
  ],
  "bhimashankar": [
    {
      "url": "/photos/bhimashankar-1.jpg",
      "alt": "The Bhimashankar temple",
      "credit": "ସୁରଥ କୁମାର ପାଢ଼ୀ",
      "license": "CC BY-SA 3.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Bhimashankar_temple,_Maharashtra.JPG"
    }
  ]
};

/** Which place's cover photo each package uses. */
export const PACKAGE_COVERS: Record<string, string> = {
  "shirdi-shani-shingnapur-darshan": "shani-shingnapur",
  "shirdi-trimbakeshwar-nashik": "trimbakeshwar",
  "shirdi-grishneshwar-ellora": "grishneshwar",
  "saptashrungi-devi-darshan": "saptashrungi-gad",
  "three-jyotirlinga-yatra": "bhimashankar",
  "maharashtra-pilgrimage-circuit": "panchavati",
  "shirdi-local-darshan": "shirdi",
  "ellora-daulatabad-heritage-trail": "daulatabad-fort",
  "bhandardara-lakes-and-falls": "bhandardara",
  "nashik-city-and-panchavati": "nashik",
  "ajanta-ellora-two-days": "ajanta-caves",
};
