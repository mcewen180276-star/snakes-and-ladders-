(function(root){'use strict';
const bank={},decades=['1960s','1970s','1980s','1990s','2000s','2010s'],topics=['Decades','Science','Environment','Geography','TV & Film','Christmas','Music','Britain','Sport','Food & Drink','History','Technology','Scotland','Books & Literature','General Knowledge'];
let seed=19423;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const rows=t=>t.trim().split('\n').map(x=>x.trim()).filter(Boolean).map(x=>x.split('|').map(v=>v.trim()));
function add(topic,question,answer,pool){const others=shuffle([...new Set(pool)].filter(v=>v!==answer)).slice(0,3);if(others.length!==3)return;const options=shuffle([answer,...others]),q={id:topic+'-'+(bank[topic]?.length||0),question,options,answer:options.indexOf(answer)};(bank[topic]||(bank[topic]=[])).push(q)}
function pairs(topic,data,forward,reverse){const a=rows(data),xs=a.map(r=>r[0]),ys=a.map(r=>r[1]);for(const [x,y] of a){add(topic,forward(x),y,ys);add(topic,reverse(y,x),x,a.filter(r=>r[1]!==y).map(r=>r[0]))}}
pairs('Science',`
Hydrogen|H
Helium|He
Lithium|Li
Beryllium|Be
Boron|B
Carbon|C
Nitrogen|N
Oxygen|O
Fluorine|F
Neon|Ne
Sodium|Na
Magnesium|Mg
Aluminium|Al
Silicon|Si
Phosphorus|P
Sulfur|S
Chlorine|Cl
Argon|Ar
Potassium|K
Calcium|Ca
Iron|Fe
Copper|Cu
Zinc|Zn
Silver|Ag
Tin|Sn
Gold|Au
Mercury|Hg
Lead|Pb
Iodine|I
Uranium|U
`,x=>'What is the chemical symbol for '+x+'?',y=>'Which element has the symbol '+y+'?');
pairs('Science',`
Gravity|Attraction between masses
Friction|Force opposing motion at a surface
Inertia|Resistance to a change in motion
Refraction|Bending of light as it changes medium
Reflection|Bouncing of light off a surface
Evaporation|Liquid changing into gas at its surface
Condensation|Gas changing into liquid
Sublimation|Solid changing directly into gas
Melting|Solid changing into liquid
Freezing|Liquid changing into solid
Photosynthesis|Making sugars using light
Respiration|Releasing chemical energy from nutrients
Mitosis|Cell division making genetically similar cells
Osmosis|Movement of water across a selectively permeable membrane
Diffusion|Net movement from high to low concentration
Atom|Basic unit of a chemical element
Molecule|Two or more atoms chemically bonded
Proton|Positively charged nuclear particle
Neutron|Uncharged nuclear particle
Electron|Negatively charged subatomic particle
Volt|Unit of electric potential difference
Ampere|Unit of electric current
Watt|Unit of power
Joule|Unit of energy
Newton|Unit of force
Pascal|Unit of pressure
Hertz|Unit of frequency
Ohm|Unit of electrical resistance
`,x=>'Which description matches '+x+'?',y=>'What is the scientific term for: '+y+'?');
pairs('Environment',`
Amphibian|Animal class including frogs and salamanders
Mammal|Vertebrate class whose females produce milk
Reptile|Vertebrate class including snakes and crocodiles
Bird|Vertebrate class characterised by feathers
Insect|Arthropod with six legs
Arachnid|Arthropod class including spiders and scorpions
Crustacean|Arthropod group including crabs and lobsters
Pollinator|An organism that transfers pollen between flowers
Herbivore|Animal that mainly eats plants
Carnivore|Animal that mainly eats other animals
Omnivore|Animal that eats plants and animals
Detritivore|Animal feeding on dead organic material
Decomposer|Organism breaking down dead matter
Nocturnal|Active primarily at night
Diurnal|Active primarily during daylight
Camouflage|Colour or pattern that helps an organism blend in
Migration|Seasonal movement between regions
Hibernation|Dormancy with reduced metabolism in cold seasons
Estivation|Dormancy during hot or dry periods
Biodiversity|Variety of living organisms
Habitat|Natural place where an organism lives
Ecosystem|Community and its physical environment
Biome|Large region characterised by climate and vegetation
Food chain|Sequence of organisms transferring food energy
Producer|Organism making organic food from inorganic sources
Predator|Animal that hunts other animals
Prey|Animal hunted by another animal
Symbiosis|Close relationship between different species
Mutualism|Relationship benefiting both partners
Parasitism|Relationship where one benefits at another's expense
Commensalism|Relationship where one benefits and the other is largely unaffected
Seed|Structure containing a young plant embryo
Root|Plant organ usually absorbing water from soil
Stamen|Pollen-producing part of a flower
Stigma|Flower surface receiving pollen
Petal|Often colourful flower structure surrounding reproductive parts
Chlorophyll|Green pigment absorbing light in plants
Stomata|Small pores allowing gas exchange in leaves
Xylem|Plant tissue transporting water and minerals
Phloem|Plant tissue transporting sugars
Germination|Growth of a seed into a young plant
Deciduous|Shedding leaves seasonally
Evergreen|Retaining green foliage throughout the year
Conifer|Plant group including pines and firs
Moss|Small non-vascular plant
Fern|Vascular plant reproducing by spores
Mycelium|Network of fungal threads
Lichen|Partnership of a fungus with an alga or cyanobacterium
Peat|Accumulated partly decomposed organic matter in waterlogged ground
Mangrove|Salt-tolerant tree of tropical tidal coasts
Coral reef|Marine structure formed chiefly by coral skeletons
Compost|Decomposed organic material used to enrich soil
`,x=>'What best describes '+x+'?',y=>'Which environmental term means: '+y+'?');
pairs('Geography',`
France|Paris
Germany|Berlin
Italy|Rome
Spain|Madrid
Portugal|Lisbon
Netherlands|Amsterdam
Belgium|Brussels
Ireland|Dublin
Norway|Oslo
Sweden|Stockholm
Finland|Helsinki
Denmark|Copenhagen
Iceland|Reykjavik
Poland|Warsaw
Czechia|Prague
Austria|Vienna
Hungary|Budapest
Greece|Athens
Romania|Bucharest
Bulgaria|Sofia
Croatia|Zagreb
Serbia|Belgrade
Slovakia|Bratislava
Slovenia|Ljubljana
Estonia|Tallinn
Latvia|Riga
Lithuania|Vilnius
Ukraine|Kyiv
Japan|Tokyo
China|Beijing
South Korea|Seoul
Thailand|Bangkok
Vietnam|Hanoi
India|New Delhi
Nepal|Kathmandu
Pakistan|Islamabad
Australia|Canberra
New Zealand|Wellington
Canada|Ottawa
United States|Washington, D.C.
Mexico|Mexico City
Brazil|Brasilia
Argentina|Buenos Aires
Chile|Santiago
Peru|Lima
Colombia|Bogota
Uruguay|Montevideo
Egypt|Cairo
Kenya|Nairobi
Ethiopia|Addis Ababa
Morocco|Rabat
Tunisia|Tunis
Ghana|Accra
Senegal|Dakar
Nigeria|Abuja
Tanzania|Dodoma
Turkey|Ankara
Saudi Arabia|Riyadh
Jordan|Amman
Oman|Muscat
Qatar|Doha
United Arab Emirates|Abu Dhabi
`,x=>'What is the capital city of '+x+'?',y=>y+' is the capital of which country?');
pairs('TV & Film',`
Jaws|Steven Spielberg
The Godfather|Francis Ford Coppola
Psycho|Alfred Hitchcock
The Wizard of Oz|Victor Fleming
Casablanca|Michael Curtiz
Titanic|James Cameron
The Shawshank Redemption|Frank Darabont
Pulp Fiction|Quentin Tarantino
The Dark Knight|Christopher Nolan
Goodfellas|Martin Scorsese
The Lord of the Rings: The Fellowship of the Ring|Peter Jackson
Alien|Ridley Scott
Back to the Future|Robert Zemeckis
The Terminator|James Cameron
Rocky|John G. Avildsen
The Matrix|Lana and Lilly Wachowski
The Grand Budapest Hotel|Wes Anderson
Amelie|Jean-Pierre Jeunet
Spirited Away|Hayao Miyazaki
Parasite|Bong Joon-ho
The King's Speech|Tom Hooper
The Social Network|David Fincher
The Lion King (1994)|Roger Allers and Rob Minkoff
Toy Story|John Lasseter
Moonlight|Barry Jenkins
`,x=>'Who directed '+x+'?',y=>'Which of these films was directed by '+y+'?');
pairs('TV & Film',`
Del Boy Trotter|Only Fools and Horses
Basil Fawlty|Fawlty Towers
Edmund Blackadder|Blackadder
Victor Meldrew|One Foot in the Grave
Geraldine Granger|The Vicar of Dibley
Hyacinth Bucket|Keeping Up Appearances
Jim Royle|The Royle Family
David Brent|The Office (UK)
Alan Partridge|I'm Alan Partridge
Father Ted Crilly|Father Ted
Dale Cooper|Twin Peaks
Walter White|Breaking Bad
Tony Soprano|The Sopranos
Homer Simpson|The Simpsons
Rachel Green|Friends
Frasier Crane|Frasier
Leslie Knope|Parks and Recreation
Michael Scott|The Office (US)
Eleven|Stranger Things
Sherlock Holmes (Benedict Cumberbatch)|Sherlock
Tommy Shelby|Peaky Blinders
Jean-Luc Picard|Star Trek: The Next Generation
Dana Scully|The X-Files
Buffy Summers|Buffy the Vampire Slayer
Carrie Bradshaw|Sex and the City
`,x=>'In which television series is '+x+' a character?',y=>'Which character appears in '+y+'?');
pairs('Music',`
Abbey Road|The Beatles
The Dark Side of the Moon|Pink Floyd
A Night at the Opera|Queen
The Joshua Tree|U2
Nevermind|Nirvana
Thriller|Michael Jackson
Purple Rain|Prince and the Revolution
Rumours|Fleetwood Mac
Hotel California|Eagles
Born to Run|Bruce Springsteen
The Rise and Fall of Ziggy Stardust and the Spiders from Mars|David Bowie
Goodbye Yellow Brick Road|Elton John
Back in Black|AC/DC
The Number of the Beast|Iron Maiden
Appetite for Destruction|Guns N' Roses
Hysteria|Def Leppard
Brothers in Arms|Dire Straits
Graceland|Paul Simon
Like a Virgin|Madonna
True Blue|Madonna
Jagged Little Pill|Alanis Morissette
What's the Story Morning Glory?|Oasis
Parklife|Blur
OK Computer|Radiohead
The Bends|Radiohead
The Miseducation of Lauryn Hill|Lauryn Hill
Faith|George Michael
The Wall|Pink Floyd
The Stone Roses|The Stone Roses
Automatic for the People|R.E.M.
Ten|Pearl Jam
Dookie|Green Day
Californication|Red Hot Chili Peppers
The Black Parade|My Chemical Romance
American Idiot|Green Day
21|Adele
25|Adele
1989|Taylor Swift
Lemonade|Beyonce
Future Nostalgia|Dua Lipa
X&Y|Coldplay
Songs in the Key of Life|Stevie Wonder
What's Going On|Marvin Gaye
Blue|Joni Mitchell
Tapestry|Carole King
Pearl|Janis Joplin
Bat Out of Hell|Meat Loaf
Parallel Lines|Blondie
London Calling|The Clash
The Queen Is Dead|The Smiths
Violator|Depeche Mode
Disintegration|The Cure
Piano Man|Billy Joel
`,x=>'Who recorded the album '+x+'?',y=>'Which album is by '+y+'?');
pairs('Britain',`
Edinburgh Castle|Edinburgh
York Minster|York
Durham Cathedral|Durham
The Roman Baths|Bath
The Clifton Suspension Bridge|Bristol
The Royal Pavilion|Brighton
The Beatles Story museum|Liverpool
The National Railway Museum|York
The Blackpool Tower|Blackpool
The Royal Shakespeare Theatre|Stratford-upon-Avon
The Eden Project|Cornwall
The Angel of the North|Gateshead
The Kelpies|Falkirk
The V&A Dundee|Dundee
The Riverside Museum|Glasgow
The Wallace Monument|Stirling
The Royal Albert Hall|London
Cardiff Castle|Cardiff
Caernarfon Castle|Caernarfon
The National Slate Museum|Llanberis
The Titanic Belfast museum|Belfast
The Giant's Causeway|County Antrim
The Robert Burns Birthplace Museum|Alloway
The Wellcome Collection|London
The Royal Observatory Greenwich|London
`,x=>'Where in the UK can you find '+x+'?',y=>'Which of these places of interest is located in '+y+'?');
pairs('Britain',`
Ben Nevis|Highest mountain in Britain
Snowdon (Yr Wyddfa)|Highest mountain in Wales
Scafell Pike|Highest mountain in England
Lough Neagh|Largest lake by area in the UK
Loch Ness|Loch famous for a legendary monster
River Severn|Longest river in Britain
River Thames|River passing through central London
River Clyde|River associated with Glasgow shipbuilding
River Mersey|River between Liverpool and the Wirral
Isle of Wight|Island across the Solent from Hampshire
Isle of Skye|Largest island of the Inner Hebrides
Arran|Island in the Firth of Clyde
Orkney|Island group north of Caithness
Shetland|Island group containing Lerwick
Pembrokeshire|Welsh county containing St Davids
Cumbria|English ceremonial county containing Lake Windermere
Kent|English county nicknamed the Garden of England
Hampshire|County containing Winchester
Dumfries and Galloway|Scottish council area containing Gretna Green
St Andrews|Fife town famous as the home of golf
Wimbledon|London district known for a grass-court tennis tournament
Troon|Ayrshire town associated with Royal Troon Golf Club
Balmoral|Royal estate in Aberdeenshire
Holyroodhouse|Official royal residence at Holyrood in Edinburgh
Downing Street|London street with the Prime Minister's official residence
`,x=>'Which description is associated with '+x+'?',y=>'Which British place fits: '+y+'?');
pairs('Christmas',`
A Christmas Carol|Ebenezer Scrooge
Home Alone|Kevin McCallister
Elf|Buddy
The Polar Express|The Conductor
It's a Wonderful Life|George Bailey
How the Grinch Stole Christmas|The Grinch
The Muppet Christmas Carol|Kermit as Bob Cratchit
The Nightmare Before Christmas|Jack Skellington
Miracle on 34th Street|Kris Kringle
Arthur Christmas|Arthur Claus
The Santa Clause|Scott Calvin
Love Actually|Daniel, played by Liam Neeson
The Holiday|Iris, played by Kate Winslet
Jingle All the Way|Howard Langston
The Snowman|A snowman who comes to life
Bad Santa|Willie T. Soke
Scrooged|Frank Cross
National Lampoon's Christmas Vacation|Clark Griswold
Klaus|Jesper the postman
The Christmas Chronicles|Kate and Teddy Pierce
`,x=>'Which character appears in the Christmas film or story '+x+'?',y=>'Which Christmas film or story features '+y+'?');
pairs('Christmas',`
Last Christmas|Wham!
All I Want for Christmas Is You|Mariah Carey
Driving Home for Christmas|Chris Rea
Merry Xmas Everybody|Slade
I Wish It Could Be Christmas Everyday|Wizzard
Fairytale of New York|The Pogues featuring Kirsty MacColl
Do They Know It's Christmas?|Band Aid
Wonderful Christmastime|Paul McCartney
Step Into Christmas|Elton John
Happy Xmas (War Is Over)|John Lennon and Yoko Ono
Underneath the Tree|Kelly Clarkson
One More Sleep|Leona Lewis
Christmas Time (Don't Let the Bells End)|The Darkness
Mistletoe|Justin Bieber
Santa Tell Me|Ariana Grande
`,x=>'Who recorded the well-known Christmas song '+x+'?',y=>'Which Christmas song is associated with '+y+'?');
pairs('Christmas',`
Advent|Period of preparation leading up to Christmas
Boxing Day|26 December in the UK
Christmas Eve|24 December
Epiphany|6 January in many Western churches
Twelfth Night|Traditional end-of-Christmas celebration
Mistletoe|Plant traditionally hung for a festive kiss
Holly|Evergreen with prickly leaves and often red berries
Poinsettia|Festive plant with brightly coloured red bracts
Yule log|Traditional festive log or log-shaped cake
Christmas cracker|Paper tube that snaps when pulled
Christmas stocking|Hanging item traditionally filled with small gifts
Nativity scene|Representation of the birth of Jesus
Frankincense|A fragrant resin given by one of the Magi in the biblical story
Myrrh|An aromatic resin also given by the Magi
Marzipan|Almond paste commonly covering a Christmas cake
Christmas pudding|Steamed dried-fruit dessert traditionally served in Britain
`,x=>'Which description fits the Christmas term '+x+'?',y=>'Which Christmas term means: '+y+'?');
function decadesPack(decade,films,albums){const all=rows(films).map(([title,year,person])=>({title,year,person,type:'film'})).concat(rows(albums).map(([title,year,person])=>({title,year,person,type:'album'})));const years=Array.from({length:10},(_,i)=>String(Number(decade.slice(0,4))+i));for(const f of all){add(decade,'In which year was the '+f.type+' '+f.title+' first released?',f.year,years);add(decade,f.type==='film'?'Who directed '+f.title+'?':'Which artist recorded the album '+f.title+'?',f.person,all.filter(x=>x.type===f.type).map(x=>x.person))}}
decadesPack('1960s',`
Psycho|1960|Alfred Hitchcock
Spartacus|1960|Stanley Kubrick
The Apartment|1960|Billy Wilder
West Side Story|1961|Robert Wise and Jerome Robbins
Breakfast at Tiffany's|1961|Blake Edwards
Lawrence of Arabia|1962|David Lean
Dr. No|1962|Terence Young
To Kill a Mockingbird|1962|Robert Mulligan
The Great Escape|1963|John Sturges
The Birds|1963|Alfred Hitchcock
From Russia with Love|1963|Terence Young
Mary Poppins|1964|Robert Stevenson
Goldfinger|1964|Guy Hamilton
My Fair Lady|1964|George Cukor
The Sound of Music|1965|Robert Wise
Doctor Zhivago|1965|David Lean
Thunderball|1965|Terence Young
The Good, the Bad and the Ugly|1966|Sergio Leone
A Man for All Seasons|1966|Fred Zinnemann
The Graduate|1967|Mike Nichols
Bonnie and Clyde|1967|Arthur Penn
2001: A Space Odyssey|1968|Stanley Kubrick
Planet of the Apes|1968|Franklin J. Schaffner
Butch Cassidy and the Sundance Kid|1969|George Roy Hill
Easy Rider|1969|Dennis Hopper
`,`
Please Please Me|1963|The Beatles
With the Beatles|1963|The Beatles
A Hard Day's Night|1964|The Beatles
Help!|1965|The Beatles
Rubber Soul|1965|The Beatles
Revolver|1966|The Beatles
Sgt. Pepper's Lonely Hearts Club Band|1967|The Beatles
Magical Mystery Tour (US LP)|1967|The Beatles
The Beatles (White Album)|1968|The Beatles
Abbey Road|1969|The Beatles
The Rolling Stones|1964|The Rolling Stones
Aftermath|1966|The Rolling Stones
Between the Buttons|1967|The Rolling Stones
Beggars Banquet|1968|The Rolling Stones
Let It Bleed|1969|The Rolling Stones
Pet Sounds|1966|The Beach Boys
The Velvet Underground & Nico|1967|The Velvet Underground and Nico
Are You Experienced|1967|The Jimi Hendrix Experience
Axis: Bold as Love|1967|The Jimi Hendrix Experience
Electric Ladyland|1968|The Jimi Hendrix Experience
Highway 61 Revisited|1965|Bob Dylan
Blonde on Blonde|1966|Bob Dylan
The Freewheelin' Bob Dylan|1963|Bob Dylan
Led Zeppelin|1969|Led Zeppelin
Tommy|1969|The Who
`);
decadesPack('1970s',`
Patton|1970|Franklin J. Schaffner
The French Connection|1971|William Friedkin
A Clockwork Orange|1971|Stanley Kubrick
The Godfather|1972|Francis Ford Coppola
Cabaret|1972|Bob Fosse
Deliverance|1972|John Boorman
The Exorcist|1973|William Friedkin
The Sting|1973|George Roy Hill
American Graffiti|1973|George Lucas
Chinatown|1974|Roman Polanski
The Godfather Part II|1974|Francis Ford Coppola
Young Frankenstein|1974|Mel Brooks
Jaws|1975|Steven Spielberg
One Flew Over the Cuckoo's Nest|1975|Milos Forman
Rocky|1976|John G. Avildsen
Taxi Driver|1976|Martin Scorsese
Star Wars|1977|George Lucas
Close Encounters of the Third Kind|1977|Steven Spielberg
Saturday Night Fever|1977|John Badham
Annie Hall|1977|Woody Allen
Grease|1978|Randal Kleiser
Superman|1978|Richard Donner
Alien|1979|Ridley Scott
Apocalypse Now|1979|Francis Ford Coppola
The Life of Brian|1979|Terry Jones
`,`
Let It Be|1970|The Beatles
Bridge over Troubled Water|1970|Simon & Garfunkel
Paranoid|1970|Black Sabbath
Led Zeppelin III|1970|Led Zeppelin
Sticky Fingers|1971|The Rolling Stones
Led Zeppelin IV|1971|Led Zeppelin
Imagine|1971|John Lennon
Tapestry|1971|Carole King
Blue|1971|Joni Mitchell
Exile on Main St.|1972|The Rolling Stones
The Rise and Fall of Ziggy Stardust and the Spiders from Mars|1972|David Bowie
Harvest|1972|Neil Young
The Dark Side of the Moon|1973|Pink Floyd
Goodbye Yellow Brick Road|1973|Elton John
Band on the Run|1973|Paul McCartney and Wings
A Night at the Opera|1975|Queen
Wish You Were Here|1975|Pink Floyd
Born to Run|1975|Bruce Springsteen
Hotel California|1976|Eagles
Songs in the Key of Life|1976|Stevie Wonder
Rumours|1977|Fleetwood Mac
Never Mind the Bollocks, Here's the Sex Pistols|1977|Sex Pistols
Parallel Lines|1978|Blondie
London Calling|1979|The Clash
The Wall|1979|Pink Floyd
`);
decadesPack('1980s',`
The Empire Strikes Back|1980|Irvin Kershner
Raiders of the Lost Ark|1981|Steven Spielberg
Chariots of Fire|1981|Hugh Hudson
E.T. the Extra-Terrestrial|1982|Steven Spielberg
Blade Runner|1982|Ridley Scott
The Thing|1982|John Carpenter
Tootsie|1982|Sydney Pollack
Return of the Jedi|1983|Richard Marquand
Scarface|1983|Brian De Palma
Ghostbusters|1984|Ivan Reitman
The Terminator|1984|James Cameron
Amadeus|1984|Milos Forman
Back to the Future|1985|Robert Zemeckis
The Goonies|1985|Richard Donner
The Breakfast Club|1985|John Hughes
Top Gun|1986|Tony Scott
Aliens|1986|James Cameron
Ferris Bueller's Day Off|1986|John Hughes
Dirty Dancing|1987|Emile Ardolino
The Princess Bride|1987|Rob Reiner
Predator|1987|John McTiernan
Die Hard|1988|John McTiernan
Rain Man|1988|Barry Levinson
Batman|1989|Tim Burton
Dead Poets Society|1989|Peter Weir
`,`
Back in Black|1980|AC/DC
The Game|1980|Queen
Remain in Light|1980|Talking Heads
Moving Pictures|1981|Rush
Tattoo You|1981|The Rolling Stones
Thriller|1982|Michael Jackson
The Number of the Beast|1982|Iron Maiden
1999|1982|Prince
Let's Dance|1983|David Bowie
Synchronicity|1983|The Police
Born in the U.S.A.|1984|Bruce Springsteen
Purple Rain|1984|Prince and the Revolution
Like a Virgin|1984|Madonna
Brothers in Arms|1985|Dire Straits
No Jacket Required|1985|Phil Collins
Graceland|1986|Paul Simon
True Blue|1986|Madonna
The Queen Is Dead|1986|The Smiths
Slippery When Wet|1986|Bon Jovi
The Joshua Tree|1987|U2
Appetite for Destruction|1987|Guns N' Roses
Bad|1987|Michael Jackson
Faith|1987|George Michael
Hysteria|1987|Def Leppard
Disintegration|1989|The Cure
`);
decadesPack('1990s',`
Goodfellas|1990|Martin Scorsese
Home Alone|1990|Chris Columbus
Pretty Woman|1990|Garry Marshall
The Silence of the Lambs|1991|Jonathan Demme
Terminator 2: Judgment Day|1991|James Cameron
Beauty and the Beast|1991|Gary Trousdale and Kirk Wise
Aladdin|1992|Ron Clements and John Musker
Reservoir Dogs|1992|Quentin Tarantino
Jurassic Park|1993|Steven Spielberg
Schindler's List|1993|Steven Spielberg
Groundhog Day|1993|Harold Ramis
The Lion King|1994|Roger Allers and Rob Minkoff
Forrest Gump|1994|Robert Zemeckis
Pulp Fiction|1994|Quentin Tarantino
The Shawshank Redemption|1994|Frank Darabont
Toy Story|1995|John Lasseter
Braveheart|1995|Mel Gibson
Se7en|1995|David Fincher
Fargo|1996|Joel Coen
Trainspotting|1996|Danny Boyle
Titanic|1997|James Cameron
Men in Black|1997|Barry Sonnenfeld
Saving Private Ryan|1998|Steven Spielberg
The Matrix|1999|Lana and Lilly Wachowski
The Sixth Sense|1999|M. Night Shyamalan
`,`
Violator|1990|Depeche Mode
Nevermind|1991|Nirvana
Ten|1991|Pearl Jam
Achtung Baby|1991|U2
Metallica (The Black Album)|1991|Metallica
Dangerous|1991|Michael Jackson
Automatic for the People|1992|R.E.M.
The Chronic|1992|Dr. Dre
In Utero|1993|Nirvana
Vs.|1993|Pearl Jam
Dookie|1994|Green Day
Definitely Maybe|1994|Oasis
Parklife|1994|Blur
The Downward Spiral|1994|Nine Inch Nails
Jagged Little Pill|1995|Alanis Morissette
(What's the Story) Morning Glory?|1995|Oasis
The Bends|1995|Radiohead
Mellon Collie and the Infinite Sadness|1995|The Smashing Pumpkins
Spice|1996|Spice Girls
OK Computer|1997|Radiohead
Be Here Now|1997|Oasis
The Colour and the Shape|1997|Foo Fighters
Ray of Light|1998|Madonna
The Miseducation of Lauryn Hill|1998|Lauryn Hill
Californication|1999|Red Hot Chili Peppers
`);
decadesPack('2000s',`
Gladiator|2000|Ridley Scott
Cast Away|2000|Robert Zemeckis
The Lord of the Rings: The Fellowship of the Ring|2001|Peter Jackson
Harry Potter and the Philosopher's Stone|2001|Chris Columbus
Shrek|2001|Andrew Adamson and Vicky Jenson
Spirited Away|2001|Hayao Miyazaki
The Lord of the Rings: The Two Towers|2002|Peter Jackson
Spider-Man|2002|Sam Raimi
Finding Nemo|2003|Andrew Stanton
The Lord of the Rings: The Return of the King|2003|Peter Jackson
Love Actually|2003|Richard Curtis
Pirates of the Caribbean: The Curse of the Black Pearl|2003|Gore Verbinski
The Incredibles|2004|Brad Bird
Shaun of the Dead|2004|Edgar Wright
Harry Potter and the Prisoner of Azkaban|2004|Alfonso Cuaron
Batman Begins|2005|Christopher Nolan
Brokeback Mountain|2005|Ang Lee
Casino Royale|2006|Martin Campbell
The Departed|2006|Martin Scorsese
Ratatouille|2007|Brad Bird
No Country for Old Men|2007|Joel and Ethan Coen
The Dark Knight|2008|Christopher Nolan
WALL-E|2008|Andrew Stanton
Up|2009|Pete Docter
Avatar|2009|James Cameron
`,`
Parachutes|2000|Coldplay
Hybrid Theory|2000|Linkin Park
Kid A|2000|Radiohead
The Marshall Mathers LP|2000|Eminem
Is This It|2001|The Strokes
Discovery|2001|Daft Punk
A Rush of Blood to the Head|2002|Coldplay
The Eminem Show|2002|Eminem
Meteora|2003|Linkin Park
Elephant|2003|The White Stripes
Dangerously in Love|2003|Beyonce
American Idiot|2004|Green Day
Hot Fuss|2004|The Killers
X&Y|2005|Coldplay
Demon Days|2005|Gorillaz
Back to Black|2006|Amy Winehouse
Whatever People Say I Am, That's What I'm Not|2006|Arctic Monkeys
The Black Parade|2006|My Chemical Romance
FutureSex/LoveSounds|2006|Justin Timberlake
Favourite Worst Nightmare|2007|Arctic Monkeys
In Rainbows|2007|Radiohead
19|2008|Adele
The Fame|2008|Lady Gaga
Viva la Vida or Death and All His Friends|2008|Coldplay
I Dreamed a Dream|2009|Susan Boyle
`);
decadesPack('2010s',`
Inception|2010|Christopher Nolan
Toy Story 3|2010|Lee Unkrich
The Social Network|2010|David Fincher
The King's Speech|2010|Tom Hooper
Harry Potter and the Deathly Hallows Part 2|2011|David Yates
The Avengers|2012|Joss Whedon
Skyfall|2012|Sam Mendes
The Hunger Games|2012|Gary Ross
Frozen|2013|Chris Buck and Jennifer Lee
Gravity|2013|Alfonso Cuaron
12 Years a Slave|2013|Steve McQueen
Interstellar|2014|Christopher Nolan
The Grand Budapest Hotel|2014|Wes Anderson
Whiplash|2014|Damien Chazelle
Mad Max: Fury Road|2015|George Miller
Inside Out|2015|Pete Docter
Star Wars: The Force Awakens|2015|J. J. Abrams
La La Land|2016|Damien Chazelle
Moonlight|2016|Barry Jenkins
Get Out|2017|Jordan Peele
Dunkirk|2017|Christopher Nolan
Black Panther|2018|Ryan Coogler
Spider-Man: Into the Spider-Verse|2018|Bob Persichetti, Peter Ramsey and Rodney Rothman
Parasite|2019|Bong Joon-ho
Avengers: Endgame|2019|Anthony and Joe Russo
`,`
My Beautiful Dark Twisted Fantasy|2010|Kanye West
Teenage Dream|2010|Katy Perry
The Suburbs|2010|Arcade Fire
21|2011|Adele
Born This Way|2011|Lady Gaga
Mylo Xyloto|2011|Coldplay
Ceremonials|2011|Florence + the Machine
Red|2012|Taylor Swift
Babel|2012|Mumford & Sons
good kid, m.A.A.d city|2012|Kendrick Lamar
Random Access Memories|2013|Daft Punk
AM|2013|Arctic Monkeys
Pure Heroine|2013|Lorde
Beyonce|2013|Beyonce
1989|2014|Taylor Swift
x|2014|Ed Sheeran
25|2015|Adele
To Pimp a Butterfly|2015|Kendrick Lamar
Purpose|2015|Justin Bieber
Lemonade|2016|Beyonce
Blackstar|2016|David Bowie
Divide|2017|Ed Sheeran
Reputation|2017|Taylor Swift
Sweetener|2018|Ariana Grande
When We All Fall Asleep, Where Do We Go?|2019|Billie Eilish
`);
pairs('Sport',`
Football|Goalkeeper
Cricket|Wicketkeeper
Tennis|Advantage
Badminton|Shuttlecock
Squash|Tin
Golf|Birdie
Rugby union|Scrum
Basketball|Three-pointer
Volleyball|Spike
Baseball|Home run
Ice hockey|Puck
Snooker|147 break
Darts|Oche
Table tennis|Paddle
Curling|Stone
Boxing|Uppercut
Fencing|Foil
Archery|Quiver
Rowing|Coxswain
Sailing|Tacking
Cycling|Peloton
Swimming|Butterfly stroke
Gymnastics|Pommel horse
Weightlifting|Clean and jerk
Judo|Ippon
Karate|Kata
Taekwondo|Roundhouse kick
Ski jumping|K-point
Figure skating|Axel
Speed skating|Clap skate
Marathon|42.195 kilometres
Triathlon|Swim, cycle, run
Biathlon|Skiing and rifle target shooting
Decathlon|Ten track and field events
Pentathlon|Five events
Water polo|Seven players in the water per team
Handball|Seven players on court per team
Netball|Goal shooter
Lacrosse|Stick with a netted head
Hurling|Sliotar
Gaelic football|Soloing the round ball off the foot
American football|Touchdown
Ten-pin bowling|Strike
Boccia|A white jack
Surfing|Riding ocean waves on a board
Skateboarding|Ollie
Equestrian dressage|Piaffe
Rock climbing|Belay
Orienteering|Map and compass navigation
Pole vault|Flexible pole to clear a bar
`,x=>'Which term is most closely associated with '+x+'?',y=>'Which sport or event is associated with '+y+'?');
pairs('Food & Drink',`
Guacamole|Avocado
Hummus|Chickpeas
Tahini|Sesame seeds
Traditional pesto|Basil
Sauerkraut|Cabbage
Tzatziki|Yoghurt and cucumber
Marmalade|Citrus fruit
Marzipan|Almonds
Polenta|Maize meal
Risotto|Rice
Gnocchi|Potato dough
Miso|Fermented soya beans
Tempeh|Whole fermented soya beans
Tofu|Soya bean curd
Falafel|Fried pulses
Baba ganoush|Aubergine
Tabbouleh|Parsley and bulgur
Couscous|Semolina granules
Borscht|Beetroot
Gazpacho|Cold tomato soup
French onion soup|Caramelised onions
Coleslaw|Shredded raw cabbage
Ratatouille|Stewed Mediterranean vegetables
Frittata|Eggs
Quiche|Savoury egg custard tart
Sushi|Vinegared rice
Tempura|Lightly battered fried food
Sashimi|Thinly sliced raw fish
Wasabi|Pungent Japanese green condiment
Kimchi|Spiced fermented vegetables
Paella|Spanish saffron rice dish
Churros|Fried ridged pastry
Tiramisu|Coffee-soaked sponge and mascarpone
Panna cotta|Set sweetened cream
Crème brûlée|Burnt sugar crust
Profiteroles|Choux pastry
Baklava|Layers of filo and nuts
Shortbread|Butter, sugar and flour
Pavlova|Meringue base
Brownie|Chocolate baked square
Scone|Tea-time baked quick bread
Rhubarb|Edible pink stalks
Saffron|Crocus stigmas
Cinnamon|Tree bark
Cloves|Dried flower buds
Vanilla|Orchid pods
Ginger|Aromatic rhizome
Coffee|Roasted seeds
Cocoa|Cacao beans
Tea|Camellia sinensis leaves
`,x=>'Which ingredient or description best matches '+x+'?',y=>'Which food or drink is best described by '+y+'?');
pairs('History',`
Magna Carta sealed|1215
Battle of Hastings|1066
First moon landing|1969
Berlin Wall fell|1989
Titanic sank|1912
World War I began|1914
World War I ended|1918
World War II began|1939
World War II ended|1945
United States Declaration of Independence|1776
French Revolution began|1789
Great Fire of London|1666
Battle of Waterloo|1815
First successful powered Wright brothers flight|1903
Sputnik 1 launch|1957
First human in space|1961
Fall of the Western Roman Empire (traditional date)|476
Norman conquest of England began|1066
Glorious Revolution in England|1688
Acts of Union of Scotland and England|1707
First modern Olympic Games|1896
Treaty of Versailles signed|1919
United Nations founded|1945
Coronation of Elizabeth II|1953
Decimal Day in the United Kingdom|1971
Launch of the first Space Shuttle mission|1981
First permanent British colony in North America at Jamestown|1607
Christopher Columbus reached the Caribbean|1492
Gutenberg Bible printing (approximate year)|1455
Spanish Armada defeated|1588
Gunpowder Plot discovered|1605
Great Exhibition in London|1851
Opening of the Suez Canal|1869
Opening of the Panama Canal|1914
Indian independence from Britain|1947
Republic of Ireland declared|1949
European Economic Community established|1957
First broadcast of BBC television from Alexandra Palace|1936
First successful English Channel swim by Matthew Webb|1875
First ascent of Mount Everest|1953
Abdication of Edward VIII|1936
Great Depression Wall Street crash|1929
Boston Tea Party|1773
Proclamation of the German Empire|1871
Signing of the Good Friday Agreement|1998
Handing over Hong Kong to China|1997
Introduction of NHS in Britain|1948
First UK general election with women voting on equal terms with men|1929
Opening of Channel Tunnel|1994
End of apartheid era South African election|1994
`,x=>'In which year did this event happen: '+x+'?',y=>'Which of these events happened in '+y+'?');
pairs('Technology',`
CPU|Central processing unit
GPU|Graphics processing unit
RAM|Random access memory
ROM|Read-only memory
USB|Universal serial bus
HTML|Hypertext markup language
CSS|Cascading style sheets
HTTP|Hypertext transfer protocol
HTTPS|Hypertext transfer protocol secure
URL|Uniform resource locator
IP|Internet protocol
DNS|Domain name system
LAN|Local area network
WAN|Wide area network
VPN|Virtual private network
GPS|Global positioning system
PDF|Portable document format
JPEG|Joint Photographic Experts Group
PNG|Portable network graphics
GIF|Graphics interchange format
SSD|Solid-state drive
HDD|Hard disk drive
NFC|Near-field communication
QR|Quick response
LED|Light-emitting diode
LCD|Liquid crystal display
OLED|Organic light-emitting diode
AI|Artificial intelligence
API|Application programming interface
OS|Operating system
UI|User interface
UX|User experience
GUI|Graphical user interface
SQL|Structured query language
SIM|Subscriber identity module
SMS|Short message service
MMS|Multimedia messaging service
PIN|Personal identification number
BIOS|Basic input/output system
FTP|File transfer protocol
SMTP|Simple mail transfer protocol
USB-C|Reversible connector type
Bluetooth|Short-range wireless communication standard
Router|Device directing traffic between networks
Modem|Device modulating and demodulating signals
Firewall|Network traffic security filter
Cache|Temporary store for fast access
Pixel|Individual picture element
Compiler|Translates source code into another form
Encryption|Transforms readable data into protected ciphertext
`,x=>'What does '+x+' stand for or describe?',y=>'Which technology term matches '+y+'?');
pairs('Scotland',`
Edinburgh|Capital city of Scotland
Glasgow|River Clyde
Dundee|River Tay waterfront
Aberdeen|Granite City
Inverness|City at the mouth of the River Ness
Stirling|Wallace Monument
Perth|River Tay at Scone
Dumfries|River Nith
Ayr|River Ayr
Kilmarnock|Home of the Rugby Park football ground
St Andrews|Historic Old Course
Gretna Green|Famous weddings
Moffat|Spa town in upper Annandale
Lockerbie|Annandale town with a West Coast Main Line railway station
Kirkcudbright|Artists' Town
Castle Douglas|Market town near Carlingwark Loch
Wigtown|Scotland's National Book Town
Stranraer|Loch Ryan
Portpatrick|Harbour village on the Rhins
New Abbey|Sweetheart Abbey
Annan|River Annan
Thornhill|Village near Drumlanrig Castle
Biggar|Town south of Lanark
Peebles|Borders town on the River Tweed
Melrose|Scottish Borders abbey
Jedburgh|Historic abbey near the Jed Water
Hawick|Scottish Borders knitwear town
Kelso|At the meeting of the Tweed and Teviot
Oban|Gateway to the Isles
Fort William|Base of Ben Nevis
Aviemore|Cairngorms resort
Pitlochry|Fish ladder
Dunfermline|Historic abbey and royal burials
Falkirk|The Kelpies
Linlithgow|Birthplace of Mary, Queen of Scots
North Berwick|Bass Rock nearby
Stonehaven|Dunnottar Castle nearby
Elgin|Ruined medieval cathedral
Lossiemouth|Moray coast town
Ullapool|Loch Broom
Portree|Largest town on Skye
Tobermory|Colourful harbour on Mull
Kirkwall|Orkney's main town
Lerwick|Shetland's main town
Stornoway|Main town on Lewis
Millport|Town on Great Cumbrae
Rothesay|Main town on Bute
Loch Lomond|Large freshwater loch near Balloch
Loch Ness|Legendary monster
Ben Nevis|Highest mountain in the UK
`,x=>'Which description or landmark is associated with '+x+'?',y=>'Which Scottish place is associated with '+y+'?');
pairs('Books & Literature',`
Pride and Prejudice|Jane Austen
Great Expectations|Charles Dickens
Jane Eyre|Charlotte Brontë
Wuthering Heights|Emily Brontë
The Tenant of Wildfell Hall|Anne Brontë
Treasure Island|Robert Louis Stevenson
The Hobbit|J. R. R. Tolkien
The Lion, the Witch and the Wardrobe|C. S. Lewis
The Wind in the Willows|Kenneth Grahame
Alice's Adventures in Wonderland|Lewis Carroll
Peter Pan|J. M. Barrie
The Secret Garden|Frances Hodgson Burnett
Little Women|Louisa May Alcott
The Adventures of Tom Sawyer|Mark Twain
Moby-Dick|Herman Melville
Frankenstein|Mary Shelley
Dracula|Bram Stoker
The War of the Worlds|H. G. Wells
Robinson Crusoe|Daniel Defoe
Gulliver's Travels|Jonathan Swift
The Adventures of Sherlock Holmes|Arthur Conan Doyle
Murder on the Orient Express|Agatha Christie
Rebecca|Daphne du Maurier
1984|George Orwell
Brave New World|Aldous Huxley
Lord of the Flies|William Golding
To Kill a Mockingbird|Harper Lee
The Great Gatsby|F. Scott Fitzgerald
The Old Man and the Sea|Ernest Hemingway
Of Mice and Men|John Steinbeck
The Catcher in the Rye|J. D. Salinger
Fahrenheit 451|Ray Bradbury
The Handmaid's Tale|Margaret Atwood
The Color Purple|Alice Walker
A Christmas Carol|Charles Dickens
The Picture of Dorian Gray|Oscar Wilde
The Jungle Book|Rudyard Kipling
Charlotte's Web|E. B. White
Matilda|Roald Dahl
The Tale of Peter Rabbit|Beatrix Potter
Winnie-the-Pooh|A. A. Milne
The Gruffalo|Julia Donaldson
The Very Hungry Caterpillar|Eric Carle
The Wonderful Wizard of Oz|L. Frank Baum
The Little Prince|Antoine de Saint-Exupéry
Around the World in Eighty Days|Jules Verne
Don Quixote|Miguel de Cervantes
War and Peace|Leo Tolstoy
Crime and Punishment|Fyodor Dostoevsky
Les Misérables|Victor Hugo
`,x=>'Who wrote '+x+'?',y=>'Which book was written by '+y+'?');

for(const [question,answer,...wrong] of rows(`
What is the smallest prime number?|2|1|3|5
How many sides has a hexagon?|6|5|7|8
How many minutes are in two and a half hours?|150|120|135|180
Which number is represented by the Roman numeral X?|10|5|50|100
How many degrees are in a right angle?|90|45|180|360
How many weeks are in a fortnight?|2|1|3|4
How many items are in three dozen?|36|24|30|48
What is 15% of 200?|30|15|20|40
How many centimetres are in a metre?|100|10|1000|10000
Which fraction is equal to one quarter?|1/4|1/3|2/3|3/4
Which shape has no straight edges?|Circle|Triangle|Square|Pentagon
Which planet is closest to the Sun?|Mercury|Venus|Earth|Mars
What is the largest planet in our Solar System?|Jupiter|Saturn|Earth|Neptune
What is the name of our galaxy?|Milky Way|Andromeda|Sombrero|Whirlpool
What is the only natural satellite of Earth?|Moon|Phobos|Titan|Europa
Which planet is famous for its prominent rings?|Saturn|Mars|Mercury|Venus
What is the most abundant gas in Earth's atmosphere?|Nitrogen|Oxygen|Hydrogen|Carbon dioxide
Which organ pumps blood around the body?|Heart|Lungs|Liver|Kidneys
How many bones are typically in an adult human body?|206|106|306|406
What is the main function of red blood cells?|Carry oxygen|Digest food|Make insulin|Filter urine
What is the hard outer layer of a tooth called?|Enamel|Dentine|Pulp|Cartilage
Which vitamin is produced in skin following UVB exposure?|Vitamin D|Vitamin C|Vitamin B12|Vitamin K
What is the largest organ of the human body?|Skin|Heart|Brain|Lungs
What is the common name for sodium chloride?|Table salt|Baking soda|Sugar|Vinegar
Which metal is liquid at typical room temperature?|Mercury|Iron|Copper|Aluminium
What is the standard freezing point of pure water in Celsius at sea level?|0|5|−10|100
Which part of a plant usually absorbs water from soil?|Roots|Flowers|Fruit|Seeds
What is a group of lions commonly called?|Pride|Pack|Herd|Flock
What type of animal is a dolphin?|Mammal|Fish|Reptile|Amphibian
Which animal is known for its black and white striped coat?|Zebra|Giraffe|Leopard|Rhino
What does a silkworm produce?|Silk|Honey|Wax|Wool
What is the largest ocean on Earth?|Pacific|Atlantic|Indian|Arctic
Which continent contains the Sahara Desert?|Africa|Asia|Australia|Europe
Which river runs through Paris?|Seine|Thames|Rhine|Danube
Which country is famous for the ancient pyramids of Giza?|Egypt|Greece|Italy|Mexico
Which city is the capital of Japan?|Tokyo|Kyoto|Osaka|Seoul
Which is the capital of Canada?|Ottawa|Toronto|Vancouver|Montreal
Which country contains the city of Barcelona?|Spain|Portugal|France|Italy
What is the highest mountain above sea level?|Mount Everest|K2|Kilimanjaro|Mont Blanc
What is the smallest continent by land area?|Australia|Europe|Antarctica|South America
Which currency is used in Japan?|Yen|Won|Yuan|Rupee
What is the largest country by land area?|Russia|Canada|China|United States
Which city is home to the Colosseum?|Rome|Athens|Paris|Madrid
Which country has a maple leaf on its national flag?|Canada|Australia|New Zealand|Ireland
What are the primary colours of light?|Red, green, blue|Red, yellow, blue|Black, white, grey|Cyan, magenta, yellow
Which instrument has keys, pedals and strings?|Piano|Trumpet|Clarinet|Drum
How many strings does a standard violin have?|4|3|5|6
What does the musical term piano mean?|Softly|Loudly|Quickly|Slowly
In which family of instruments is a trumpet?|Brass|Woodwind|String|Percussion
Which composer wrote The Four Seasons?|Vivaldi|Mozart|Beethoven|Bach
Which composer wrote The Magic Flute?|Mozart|Chopin|Vivaldi|Handel
Which artist painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Raphael|Rembrandt
Which artist painted The Starry Night?|Vincent van Gogh|Claude Monet|Pablo Picasso|Salvador Dalí
The Taj Mahal is made largely from which material?|White marble|Red brick|Granite|Timber
The Statue of Liberty was a gift to the US from which country?|France|Spain|Britain|Canada
What is a traditional Japanese poem with a 5-7-5 sound pattern called?|Haiku|Limerick|Sonnet|Ballad
How many lines are in a traditional sonnet?|14|8|12|16
Which language is the term bonjour from?|French|Italian|Spanish|German
Which word means thank you in Spanish?|Gracias|Bonjour|Danke|Ciao
What is the plural of mouse when referring to the animal?|Mice|Mouses|Mouse|Meese
Which word is a palindrome?|Level|Letter|Logic|Lemon
Which is the past tense of swim?|Swam|Swimmed|Swum|Swimming
Which punctuation mark usually ends a direct question?|Question mark|Comma|Semicolon|Apostrophe
Which is a synonym for rapid?|Fast|Slow|Quiet|Wide
Which of these foods is usually made from milk?|Cheese|Bread|Pasta|Rice
What is the main ingredient in popcorn?|Maize|Wheat|Barley|Oats
Which fruit is traditionally used in a tarte Tatin?|Apple|Lemon|Banana|Orange
Which country is associated with sushi?|Japan|Italy|Mexico|Greece
Which herb is commonly paired with mozzarella and tomatoes in a Caprese salad?|Basil|Mint|Rosemary|Sage
Which type of pasta name translates as little strings?|Spaghetti|Penne|Fusilli|Farfalle
Which fruit is dried to make a prune?|Plum|Grape|Peach|Apricot
What is a dried grape called?|Raisin|Prune|Date|Fig
Which nut is traditionally used in marzipan?|Almond|Walnut|Hazelnut|Chestnut
Which part of an egg is typically yellow?|Yolk|White|Shell|Albumen
Which board game uses a queen and a king?|Chess|Draughts|Dominoes|Backgammon
How many pieces does each player begin with in standard chess?|16|12|20|24
What is the highest possible score from three standard darts?|180|150|170|200
How many points is the centre bullseye on a standard dartboard?|50|25|40|60
How many numbered balls are used in a standard game of 8-ball pool?|15|8|9|22
In tennis, what is the score called at 40–40?|Deuce|Love|Advantage|Match point
In golf, what is two under par on one hole called?|Eagle|Birdie|Bogey|Albatross
Which event consists of swimming, cycling and running?|Triathlon|Decathlon|Biathlon|Pentathlon
Which sport traditionally uses a pommel horse?|Gymnastics|Equestrian|Athletics|Fencing
How many players are on a football team on the pitch at kick-off?|11|9|10|12
What is the usual name of the person who judges a cricket match on the field?|Umpire|Referee|Goalkeeper|Coach
What is the name of the first month of the Gregorian calendar?|January|March|July|December
How many days are in a leap year?|366|364|365|367
Which month has 28 days in a non-leap year?|February|April|July|November
What annual celebration is on 31 October?|Halloween|Christmas|Easter|Boxing Day
What date is Boxing Day in the UK?|26 December|24 December|25 December|31 December
Which day follows Sunday?|Monday|Tuesday|Saturday|Friday
Which direction is opposite north-east?|South-west|North-west|South-east|North
What is the standard unit of electrical current?|Ampere|Volt|Watt|Ohm
Which unit measures frequency?|Hertz|Joule|Newton|Pascal
Which unit measures force?|Newton|Kelvin|Watt|Hertz
Which tool is used to measure temperature?|Thermometer|Barometer|Compass|Anemometer
Which instrument measures atmospheric pressure?|Barometer|Thermometer|Speedometer|Odometer
Which instrument measures wind speed?|Anemometer|Hygrometer|Thermometer|Barometer
Which natural phenomenon is measured on magnitude scales such as the moment magnitude scale?|Earthquakes|Rainfall|Wind speed|Tides
What is the name for the bright flash caused by electrical discharge during a storm?|Lightning|Thunder|Hail|Fog
`)){add('General Knowledge',question,answer,wrong)}
// Replace shared reverse prompts with distinct questions while keeping IDs stable.
const replacements=[
['TV & Film',27,'Which film features a speeding bus that must stay above 50 mph?','Speed','Die Hard','Point Break','The Rock'],
['Music',39,'Which musical instrument does a drummer primarily play?','Drums','Bass guitar','Harp','Saxophone'],
['Music',49,'Which band recorded the album A Night at the Opera?','Queen','Radiohead','The Who','The Rolling Stones'],
['Music',55,'Which British band recorded the album Brothers in Arms?','Dire Straits','Pink Floyd','Genesis','The Police'],
['Music',69,'Which band recorded Nevermind?','Nirvana','Green Day','Pearl Jam','Oasis'],
['Music',73,'Which singer released the album 1989?','Taylor Swift','Adele','Dua Lipa','Katy Perry'],
['Britain',15,'Which English city is home to York Minster?','York','Bath','Chester','Oxford'],
['Britain',47,'Which landmark is beside the Westminster end of Westminster Bridge?','Big Ben and the Houses of Parliament','Tower Bridge','St Paul’s Cathedral','Nelson’s Column'],
['Britain',49,'Which London park contains the Royal Observatory?','Greenwich Park','Hyde Park','Regent’s Park','Richmond Park'],
['History',35,'Who won the Battle of Hastings?','William the Conqueror','Harold Godwinson','Edward the Confessor','Alfred the Great'],
['History',45,'Which organisation was founded in 1945 to promote international cooperation?','United Nations','European Union','NATO','League of Nations'],
['History',67,'Which waterway links the Atlantic and Pacific oceans through Central America?','Panama Canal','Suez Canal','Kiel Canal','Corinth Canal'],
['History',73,'What was the name of the first artificial Earth satellite?','Sputnik 1','Apollo 11','Voyager 1','Explorer 1'],
['History',79,'Which mountain was first successfully climbed by Edmund Hillary and Tenzing Norgay in 1953?','Everest','K2','Kilimanjaro','Mont Blanc'],
['History',81,'Which British king abdicated in 1936?','Edward VIII','George V','George VI','Edward VII'],
['History',95,'Which country held the first modern Olympic Games in 1896?','Greece','France','Italy','Britain'],
['History',99,'Who became president of South Africa in 1994?','Nelson Mandela','Desmond Tutu','F. W. de Klerk','Thabo Mbeki'],
['Books & Literature',69,'What is the name of the miser in A Christmas Carol?','Ebenezer Scrooge','Oliver Twist','David Copperfield','Mr Pickwick']
];
for(const [topic,i,question,answer,...wrong] of replacements){const options=shuffle([answer,...wrong]);bank[topic][i]={id:topic+'-'+i,question,options,answer:options.indexOf(answer)}}
function forTopic(topic,decade){return bank[topic==='Decades'?decade:topic]||[]}
const api={bank,topics,decades,forTopic};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.QuizBank=api;
})(typeof globalThis!=='undefined'?globalThis:this);
