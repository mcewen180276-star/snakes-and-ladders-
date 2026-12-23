(function(root){'use strict';
// Original party prompts and illustrative point values; these are not measured survey results.
const raw=`Something people forget when leaving home|Keys~house keys~car keys|Phone~mobile|Wallet~purse|Coat~jacket|Glasses~spectacles|Umbrella~brolly
Something you might find under a sofa cushion|Coins~money~change|Remote~remote control|Crumbs~food crumbs|Pen~pencil|Toy~toys|Hair tie~hair bobble
Something people do when the weather is miserable|Watch television~tv~watch tv|Read a book~read|Stay in bed~sleep|Make soup~cook|Play games~board games|Drink tea~coffee~hot drink
Something you pack for a beach holiday|Swimwear~swimsuit~bikini~trunks|Sunscreen~sun cream~sun lotion|Towel~beach towel|Sunglasses~shades|Flip-flops~sandals|Hat~sun hat
A food often served at a barbecue|Burgers~burger~hamburgers|Sausages~sausage~hot dogs|Chicken~chicken wings|Corn on the cob~corn~sweetcorn|Ribs~pork ribs|Potato salad
Something you might put on toast|Butter~margarine|Jam~marmalade|Cheese~cheddar|Beans~baked beans|Eggs~egg~scrambled eggs|Chocolate spread~nutella
A reason someone might be late for work|Traffic~traffic jam|Overslept~slept in|Missed bus~late bus~train|Car trouble~breakdown|Children~school run|Lost keys~could not find keys
Something you take on a picnic|Sandwiches~sandwich|Blanket~rug|Drinks~juice~water|Crisps~chips|Fruit~apples|Basket~picnic basket
Something in a kitchen drawer|Cutlery~fork~knife~spoon|Scissors|Tin opener~can opener|Corkscrew~bottle opener|Tea towel~towel|Measuring spoons
A place people queue|Supermarket~shop~checkout|Airport~security|Bus stop~bus|Cinema~theatre|Bank|Post office
A sound heard in the morning|Alarm~alarm clock|Birdsong~birds|Kettle~boiling kettle|Traffic~cars|Shower~water|Radio~music
Something associated with Scotland|Bagpipes~pipes|Haggis|Kilts~kilt~tartan|Castles~castle|Loch Ness~nessie|Whisky~whiskey
A job that involves a uniform|Police officer~police~cop|Nurse~doctor|Firefighter~fireman|Soldier~army|Pilot|Security guard
A food people order for delivery|Pizza|Chinese~chinese food|Curry~indian~indian food|Fish and chips~chippy|Burgers~burger|Kebab~doner
Something you find in a garden shed|Lawnmower~mower|Spade~shovel|Rake|Plant pots~pots|Watering can|Tools~hammer
A thing that can ruin a picnic|Rain~bad weather|Wasps~wasp~bees|Wind|Ants~insects|Forgot food~no food|Mud
Something children often ask for|Sweets~candy~chocolate|Toys~toy|Pocket money~money|Ice cream|A pet~dog~cat|Screen time~phone~tablet
A popular sandwich filling|Cheese~cheddar|Ham|Tuna~tuna mayonnaise|Chicken|Egg~egg mayonnaise|Bacon
Something found at a swimming pool|Water|Lifeguard|Changing rooms~locker|Swimming lanes~lane ropes|Floats~float|Showers~shower
Something people do before bed|Brush teeth~clean teeth|Read~read book|Set alarm~alarm|Check phone~phone|Watch TV~television|Put on pyjamas~pjs
A thing you might buy at a bakery|Bread~loaf|Cake~cakes|Rolls~buns|Croissant~croissants|Pies~pie|Doughnuts~donuts
A type of flower people grow in gardens|Rose~roses|Tulip~tulips|Daffodil~daffodils|Sunflower~sunflowers|Lavender|Daisy~daisies
Something you see at a Christmas party|Christmas tree~tree|Crackers~christmas crackers|Santa~father christmas|Presents~gifts|Tinsel~decorations|Mince pies~mince pie
Something you do on a train journey|Look out window~look outside|Read~book|Use phone~phone|Listen to music~music|Sleep~nap|Eat~snack
A reason to call a plumber|Leaking pipe~leak|Blocked drain~blocked sink|Broken toilet~toilet|No hot water~boiler|Burst pipe|Install bathroom~new bathroom
Something you bring to a gym|Water bottle~water|Towel|Trainers~shoes|Headphones~earphones|Gym bag~bag|Membership card~pass
Something people collect|Stamps~stamp|Coins~coin|Books~book|Records~vinyl|Postcards~postcard|Models~figurines
Something found in a hotel room|Bed|Television~TV|Towels~towel|Kettle|Mirror|Hairdryer~hair dryer
A common topping for pizza|Cheese~mozzarella|Pepperoni|Mushrooms~mushroom|Ham|Pineapple|Onions~onion
Something you use to clean the house|Vacuum~hoover|Cloth~duster|Mop|Bleach~disinfectant|Brush~broom|Sponge
A place children enjoy visiting|Playground~park|Zoo|Swimming pool~pool|Cinema|Theme park~funfair|Beach
Something you might see on a farm|Cow~cows|Sheep|Tractor|Pig~pigs|Chicken~chickens|Barn
Something that has wheels|Car|Bicycle~bike|Bus|Lorry~truck|Train|Pram~pushchair
A reason to put the heating on|Cold weather~cold|Winter|Dry clothes~drying clothes|Snow~snowing|Guests~visitors|Warm bathroom
A food served with roast dinner|Roast potatoes~potatoes|Gravy|Yorkshire pudding~yorkshire puddings|Carrots|Peas|Stuffing
Something you might find in a school bag|Books~book|Pencil case~pencils|Lunch~lunchbox|Homework|Water bottle~water|Ruler
A thing you wear on your head|Hat~cap|Helmet|Glasses~sunglasses|Headband~hairband|Crown|Scarf~headscarf
A fruit used in a smoothie|Banana~bananas|Strawberry~strawberries|Mango|Blueberries~blueberry|Apple~apples|Pineapple
Something people do on New Year's Eve|Watch fireworks~fireworks|Party~dance|Count down~countdown|Sing~auld lang syne|Drink~toast|Make resolutions~resolutions
A thing you might see in a park|Trees~tree|Bench~benches|Grass|Dogs~dog|Playground~swings|Ducks~duck
Something you put in a cup of tea|Milk|Sugar|Tea bag~teabag|Hot water~water|Lemon|Honey
A reason to own a dog|Companionship~company|Exercise~walks|Protection~security|Love animals~love dogs|Family pet~children|Help with disability~guide dog
Something people often do on Sunday|Have roast dinner~roast~sunday lunch|Lie in~sleep|Watch sport~football|Go for a walk~walk|Shopping~shop|Visit family~family
A place where you need a ticket|Cinema|Train~railway|Bus|Concert~gig|Football match~stadium|Theatre
Something you might lose on a windy day|Hat~cap|Umbrella~brolly|Paper~newspaper|Scarf|Washing~clothes|Balloon
Something people put on a mantelpiece|Photos~photographs~pictures|Clock|Candles~candle|Ornaments~ornament|Flowers~vase|Cards~greeting cards
A common excuse for not exercising|Too tired~tired|No time~busy|Bad weather~rain|Injury~hurt|No motivation~lazy|Too expensive~cost
A food you eat with a spoon|Soup|Cereal~porridge|Yoghurt~yogurt|Ice cream|Pudding~custard|Rice~rice pudding
Something you might see at a wedding|Bride|Groom|Cake~wedding cake|Flowers~bouquet|Rings~ring|Dancing~dance
Something that makes a house smell good|Cooking~food|Candles~scented candle|Air freshener|Flowers~fresh flowers|Baking~cake|Cleaning~cleaning products
Something you might take camping|Tent|Sleeping bag|Torch~flashlight|Camping stove~stove|Water~water bottle|First aid kit
A thing people do at the seaside|Swim~swimming|Sunbathe~sunbathing|Build sandcastles~sandcastle|Eat ice cream~ice cream|Walk~walk along beach|Collect shells~shells
A board game played with dice|Snakes and ladders~snakes & ladders|Monopoly|Ludo|Backgammon|Yahtzee~yacht dice|Trivial pursuit
A thing you might find in a garage|Car|Tools~toolbox|Bicycle~bike|Ladder|Paint~paint tins|Freezer
A food commonly eaten at breakfast|Cereal~porridge|Toast|Eggs~egg|Bacon|Yoghurt~yogurt|Fruit
A thing people do at a birthday party|Eat cake~cake|Sing happy birthday~sing|Open presents~gifts|Play games~games|Dance~dancing|Blow candles~candles
Something you often see in a dentist's waiting room|Chairs~seats|Magazines~magazine|Reception desk~reception|Posters~poster|Clock|Water cooler
A thing people put in a suitcase|Clothes~clothing|Shoes~trainers|Toiletries~toothbrush|Underwear~pants|Passport|Phone charger~charger
A sport played with a ball|Football~soccer|Rugby|Tennis|Basketball|Cricket|Golf
Something people might do by a loch|Walk~walking|Fish~fishing|Picnic|Kayak~canoe|Take photos~photography|Swim~swimming
Something found in a toolbox|Hammer|Screwdriver|Pliers|Spanner~wrench|Tape measure|Drill
An animal people might keep as a pet|Dog|Cat|Fish~goldfish|Rabbit|Hamster|Bird~budgie
A place people go when hungry|Restaurant|Cafe~coffee shop|Takeaway|Kitchen~home|Pub|Supermarket~shop
Something you can make with an egg|Omelette~omelet|Scrambled eggs~scramble|Cake|Fried egg~fried eggs|Boiled egg~boiled eggs|Pancakes~pancake`;
const points=[30,23,17,13,10,7];
const questions=raw.trim().split('\n').map((line,i)=>{let [prompt,...answers]=line.split('|');return {id:i,prompt,answers:answers.map((a,j)=>{let [text,...aliases]=a.split('~');return {text,aliases,points:points[j]}})}});
if(typeof module!=='undefined'&&module.exports)module.exports=questions;else root.SurveyBank=questions;
})(typeof globalThis!=='undefined'?globalThis:this);
