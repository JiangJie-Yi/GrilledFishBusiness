"""The grill's food (items 1824 and 1831, the owner's 「目前的 3D 食材都顯得太過簡陋，請另外開一項任務重做，細節的部分都要做到」, 「模型布線要好看、均勻」,
「光影材質要更細緻」, 「燒烤出來的食物看起來太虛、小小的，比例很不真實。請做得豐富、飽滿一些，讓東西看起來就很好吃」): the list of them, and the
pages of pictures they share. Their shapes and how they're painted are in foodfish.py, foodmeat.py and foodveg.py, the kit they're made with is
foodkit.py; blender/grilledfish.py puts them on their sticks round the hearth and exports them.

    blender -b --factory-startup --python blender/food.py -- <out dir> <page or food names, commas between>

draws those foods by themselves (raw, done, burnt; the wires of the low model), to look at while they're made.

Sizes in the grill's units (two to a metre at the bar): 0.02 is a centimetre on a customer's plate, and at the fire: a food is one size
everywhere (game/service/plateSize). Every food's faces are of one density (docs/MODELING.md): quads some 2 cm a side.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foodfish import aji, ayu, buri, gindara, hokke, iwashi, mackerel, nodoguro, prawns, salmon, saury, scallops, shishamo, squid        # noqa: E402
from foodhouse import ebi_maki, ise_ebi, kinki, odori_ayu, toro_iwashi  # noqa: E402
from foodloose import miso_liquid, miso_soup, net_mochi, onigiri, potato, sweet_potato  # noqa: E402
from foodmeat import blood_cake, pork_belly, sausage, yakitori                # noqa: E402
from foodveg import (asparagus, carrot, corn, cucumber, daikon, eggplant, gobo, king_oyster, negi, okra, onion, paprika, piman, shiitake, shishito,  # noqa: E402
                     tomato)

FOODS = {
    "Mackerel": mackerel, "Saury": saury, "Aji": aji, "ExtraFish": ayu, "Nodoguro": nodoguro, "Iwashi": iwashi, "Shishamo": shishamo,
    "Hokke": hokke, "Salmon": salmon, "Buri": buri, "Gindara": gindara, "Squid": squid, "Scallop": scallops, "ShrimpSkewer": prawns,
    "Yakitori": yakitori, "PorkBelly": pork_belly, "Sausage": sausage, "BloodCake": blood_cake,
    "GrilledShiitake": shiitake, "KingOyster": king_oyster, "Eggplant": eggplant, "GrilledCorn": corn, "Negi": negi, "Onion": onion, "Carrot": carrot, "Gobo": gobo,
    "Daikon": daikon, "Tomato": tomato, "Cucumber": cucumber, "Okra": okra, "Shishito": shishito, "Piman": piman, "Paprika": paprika, "Asparagus": asparagus,
    "Onigiri": onigiri, "NetMochi": net_mochi, "Potato": potato, "SweetPotato": sweet_potato,
    "IseEbi": ise_ebi, "Kinki": kinki, "OdoriAyu": odori_ayu, "ToroIwashi": toro_iwashi, "EbiMaki": ebi_maki,
    # (and one that's not grilled: a bowl of miso soup, and its soup)
    "MisoSoup": miso_soup, "MisoLiquid": miso_liquid,
}
# (each page one picture of 1024: four foods, some 750 texels a unit, 15 a centimetre)
PAGES = {
    "FoodPilot": ["Mackerel", "Salmon", "Yakitori", "GrilledShiitake"],
    "FoodFish1": ["Saury", "Aji", "Iwashi"],
    "FoodFish2": ["ExtraFish", "Nodoguro", "Shishamo", "Hokke"],
    "FoodFish3": ["Buri", "Gindara", "Squid"],
    "FoodMeat": ["PorkBelly", "Sausage", "BloodCake"],
    "FoodSea": ["Scallop", "ShrimpSkewer"],
    "FoodVeg1": ["KingOyster", "Eggplant", "GrilledCorn"],
    "FoodVeg2": ["Negi", "Onion", "Carrot", "Gobo"],
    "FoodVeg3": ["Daikon", "Tomato", "Cucumber", "Okra"],
    "FoodVeg4": ["Shishito", "Piman", "Paprika", "Asparagus"],
    "FoodHouse": ["IseEbi", "Kinki", "OdoriAyu", "ToroIwashi", "EbiMaki"],
    "FoodLoose": ["Onigiri", "NetMochi", "Potato", "SweetPotato", "MisoSoup", "MisoLiquid"],
}


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:]
    import foodlook
    foodlook.main(argv, FOODS, PAGES)
