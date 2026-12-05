package com.jdswe.estudio.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class BoardSceneTest {
    private val scene = """
        {"type":"excalidraw","elements":[
          {"type":"rectangle","x":100,"y":50,"width":200,"height":100,"strokeColor":"#1e1e1e","backgroundColor":"#a5d8ff","strokeWidth":2,"angle":0,"isDeleted":false},
          {"type":"text","x":120,"y":80,"width":60,"height":20,"text":"Hola","fontSize":20,"strokeColor":"#1e1e1e"},
          {"type":"line","x":10,"y":10,"width":5,"height":5,"points":[[0,0],[90,40]],"strokeColor":"#e03131"},
          {"type":"rectangle","x":0,"y":0,"width":10,"height":10,"isDeleted":true},
          {"type":"image","x":0,"y":0,"width":10,"height":10}
        ],"appState":{}}
    """.trimIndent()

    @Test fun parsesOnlyVisibleShapes() {
        val elements = parseBoardScene(scene)
        assertEquals(3, elements.size)
        assertEquals(listOf("rectangle", "text", "line"), elements.map { it.type })
        assertEquals("Hola", elements[1].text)
        assertEquals("#a5d8ff", elements[0].fill)
        assertEquals(listOf(0f to 0f, 90f to 40f), elements[2].points)
    }

    @Test fun brokenJsonIsEmpty() {
        assertTrue(parseBoardScene("not json").isEmpty())
        assertTrue(parseBoardScene("").isEmpty())
    }

    @Test fun boundsIncludePointsAndShapes() {
        val b = boardBounds(parseBoardScene(scene))!!
        assertEquals(10f, b.minX, 0.01f)
        assertEquals(10f, b.minY, 0.01f)
        assertEquals(300f, b.maxX, 0.01f)
        assertEquals(150f, b.maxY, 0.01f)
        assertNull(boardBounds(emptyList()))
    }

    @Test fun fitCentersAndScales() {
        val t = fitBoard(BoardBounds(0f, 0f, 100f, 50f), canvasWidth = 200f, canvasHeight = 200f, padding = 10f)
        assertEquals(1.8f, t.scale, 0.01f)
        assertEquals(10f, t.px(0f), 0.01f)
        assertEquals(190f, t.px(100f), 0.01f)
        // Vertically it is centered: (200 - 2*10 - 50*1.8) / 2 = 45
        assertEquals(55f, t.py(0f), 0.01f)
    }
}
