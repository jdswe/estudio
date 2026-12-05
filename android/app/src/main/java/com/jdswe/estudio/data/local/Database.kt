package com.jdswe.estudio.data.local

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

/**
 * Local mirror of `public.items` in Supabase. [data] is the item's JSON as text so web and
 * Android share one schema; [dirty] marks local changes that still have to be pushed.
 */
@Entity(tableName = "items", indices = [Index("kind"), Index("dirty")])
data class ItemEntity(
    @PrimaryKey val id: String,
    val kind: String,
    val data: String,
    val deleted: Boolean,
    val updatedAt: String,
    val dirty: Boolean,
)

@Dao
interface ItemDao {
    @Query("SELECT * FROM items WHERE kind = :kind AND deleted = 0")
    fun observeKind(kind: String): Flow<List<ItemEntity>>

    @Query("SELECT * FROM items WHERE kind = :kind AND deleted = 0 ORDER BY updatedAt DESC")
    suspend fun byKind(kind: String): List<ItemEntity>

    @Query("SELECT * FROM items WHERE id = :id")
    suspend fun get(id: String): ItemEntity?

    @Query("SELECT * FROM items WHERE dirty = 1")
    suspend fun dirty(): List<ItemEntity>

    @Upsert
    suspend fun upsert(items: List<ItemEntity>)

    /** Clears the dirty flag only if the item was not edited again while it was being pushed. */
    @Query("UPDATE items SET dirty = 0 WHERE id = :id AND updatedAt = :pushedAt")
    suspend fun markCleanOne(id: String, pushedAt: String)

    @Query("DELETE FROM items")
    suspend fun clear()
}

@Database(entities = [ItemEntity::class], version = 1, exportSchema = true)
abstract class AppDatabase : RoomDatabase() {
    abstract fun items(): ItemDao

    companion object {
        fun create(context: Context): AppDatabase =
            Room.databaseBuilder(context, AppDatabase::class.java, "estudio.db").build()
    }
}
