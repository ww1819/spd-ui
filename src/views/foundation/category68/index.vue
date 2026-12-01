<template>
  <div class="app-container list-page">
    <el-row :gutter="20">
      <!-- 左侧树形菜单 -->
      <el-col :span="6">
        <el-card class="tree-card">
          <el-tree
            :data="treeData"
            :props="treeProps"
            node-key="category68Id"
            highlight-current
            @node-click="handleNodeClick"
            :indent="20"
            :default-expanded-keys="defaultExpandedKeys"
        >
            <span slot-scope="{ node }" class="custom-tree-node">
              <i class="el-icon-folder-opened" />
              <span>{{ node.label }}</span>
            </span>
          </el-tree>
        </el-card>
      </el-col>

      <!-- 右侧表格区域 -->
      <el-col :span="18">
        <div class="query-container" v-show="showSearch">
          <div class="form-fields-container list-query-panel">
            <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
              <more-search-bar
                ref="moreSearchBar"
                v-model="moreSearchTypes"
                :options="moreSearchOptions"
                :storage-key="moreSearchStorageKey"
                :default-types="builtInMoreSearchDefaults"
                :auto-load="false"
                @change="onMoreSearchTypesChange"
                @search="handleQuery"
                @reset="resetQuery"
              >
                <div
                  v-for="t in moreSearchTypes"
                  :key="t"
                  class="more-search-dynamic-field more-search-field--text"
                >
                  <el-input
                    v-model="queryParams[t]"
                    :placeholder="moreSearchPlaceholderFor(t)"
                    clearable
                    class="more-search-input more-search-input--dynamic"
                    @keyup.enter.native="handleQuery"
                  />
                </div>
              </more-search-bar>
            </el-form>
          </div>
        </div>

        <el-row :gutter="0" class="mb8 list-toolbar">
          <div class="list-toolbar-left">
            <el-button
              type="primary"
              size="small"
              class="spd-btn spd-btn--primary"
              @click="handleAdd"
              v-hasPermi="['foundation:category68:add']"
            >新增</el-button>
            <el-button
              size="small"
              class="spd-btn spd-btn--secondary"
              :disabled="single"
              @click="handleUpdate"
              v-hasPermi="['foundation:category68:edit']"
            >修改</el-button>
            <el-button
              size="small"
              class="spd-btn spd-btn--secondary"
              :disabled="single"
              @click="handleDelete"
              v-hasPermi="['foundation:category68:remove']"
            >删除</el-button>
            <el-button
              size="small"
              class="spd-btn spd-btn--secondary"
              @click="handleExport"
              v-hasPermi="['foundation:category68:export']"
            >导出</el-button>
          </div>
          <div class="list-toolbar-right">
            <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
          </div>
        </el-row>

        <el-table v-loading="loading" :data="category68List" :row-class-name="category68Index" @selection-change="handleSelectionChange" height="calc(100vh - 330px)" stripe>
          <el-table-column type="selection" width="55" align="center" />
          <el-table-column label="序号" align="center" prop="index" width="60" min-width="60"/>
          <el-table-column label="标准分类代码" align="center" prop="category68Code" width="140" min-width="140" show-overflow-tooltip/>
          <el-table-column label="分类名称" align="center" prop="category68Name" width="220" min-width="220" show-overflow-tooltip/>
          <el-table-column label="上级分类" align="center" width="200" min-width="200" show-overflow-tooltip>
            <template slot-scope="scope">
              <span v-if="scope.row.parentId && scope.row.parentId !== 0">{{ getParentCategoryName(scope.row.parentId) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="创建日期" align="center" prop="createTime" width="120" min-width="120">
            <template slot-scope="scope">
              <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d}') }}</span>
            </template>
          </el-table-column>
          <el-table-column label="是否" align="center" width="100" min-width="100">
            <template slot-scope="scope">
              <el-switch
                v-model="scope.row.delFlag"
                :active-value="0"
                :inactive-value="1"
                @change="handleStatusChange(scope.row)"
              ></el-switch>
            </template>
          </el-table-column>
          <el-table-column label="操作" align="center" class-name="small-padding fixed-width" width="140" min-width="140">
            <template slot-scope="scope">
              <el-button
                size="small"
                type="text"
                @click="handleUpdate(scope.row)"
                v-hasPermi="['foundation:category68:edit']"
              >修改</el-button>
              <el-button
                size="small"
                type="text"
                @click="handleDelete(scope.row)"
                v-hasPermi="['foundation:category68:remove']"
              >删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-show="total>0"
          :total="total"
          :page.sync="queryParams.pageNum"
          :limit.sync="queryParams.pageSize"
          @pagination="getList"
        />
      </el-col>
    </el-row>

    <!-- 添加或修改68分类对话框 -->
    <!-- 方案 A：常驻挂载 + v-show；关闭/X/取消统一瞬时隐藏 -->
    <Category68EditDialog
      v-if="editDialogMounted"
      v-show="open"
    />
  </div>
</template>

<script>
import { listCategory68, getCategory68, delCategory68, addCategory68, updateCategory68, treeselect } from "@/api/foundation/category68";

export default {
  name: "Category68",
  components: {
    Category68EditDialog: () => import('./components/Category68EditDialog')
  },
  computed: {
    moreSearchStorageKey() {
      return "spd.foundation.category68.moreSearchTypes";
    },
    builtInMoreSearchDefaults() {
      return ["category68Code", "category68Name"];
    },
    isDisabled() {
      return this.form.category68Id != null;
    }
  },
  data() {
    return {
      // 树形数据
      treeData: [],
      treeProps: {
        label: 'category68Name',
        children: 'children'
      },
      // 默认展开的节点keys（一级分类）
      defaultExpandedKeys: [],
      // 遮罩层
      loading: true,
      // 选中数组
      ids: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 68分类表格数据
      category68List: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      moreSearchTypes: [],
      moreSearchOptions: [
        { value: "category68Code", label: "标准分类代码" },
        { value: "category68Name", label: "分类名称" }
      ],
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        category68Code: null,
        category68Name: null,
      },
      // 表单参数
      form: {},
      // 父级分类选项
      parentOptions: [],
      // 分类映射（用于根据ID快速查找分类名称）
      categoryMap: {},
      // 表单校验
      rules: {
        category68Code: [
          { required: true, message: "标准分类代码不能为空", trigger: "blur" }
        ],
        category68Name: [
          { required: true, message: "68分类名称不能为空", trigger: "blur" }
        ],
      }
    };
  },
  created() {
    this.moreSearchTypes = this.loadMoreSearchDefaults();
    this.onMoreSearchTypesChange();
    this.getList();
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/Category68EditDialog').catch(() => {});
        if (!this.editDialogMounted) {
          this.editDialogMounted = true;
        }
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => run(), { timeout: 1500 });
      } else {
        setTimeout(run, 300);
      }
    },

    moreSearchPlaceholderFor(t) {
      const map = { category68Code: "标准分类代码", category68Name: "分类名称" };
      return map[t] || "请输入";
    },
    loadMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.loadDefaults === "function") {
        return bar.loadDefaults();
      }
      const fallback = this.builtInMoreSearchDefaults.slice();
      try {
        const raw = localStorage.getItem(this.moreSearchStorageKey);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return fallback;
        const allow = new Set(this.moreSearchOptions.map(o => o.value));
        const cleaned = parsed.filter(v => allow.has(v));
        return cleaned.length ? cleaned : fallback;
      } catch (e) {
        return fallback;
      }
    },
    applyMoreSearchToQueryParams(target) {
      const set = new Set(this.moreSearchTypes || []);
      ["category68Code", "category68Name"].forEach((k) => {
        if (!set.has(k)) target[k] = null;
      });
    },
    onMoreSearchTypesChange() {
      this.applyMoreSearchToQueryParams(this.queryParams);
    },
    /** 查询68分类列表 */
    getList() {
      this.loading = true;
      const params = { ...this.queryParams };
      this.applyMoreSearchToQueryParams(params);
      // 并行获取列表数据和树形数据
      Promise.all([
        listCategory68(params),
        treeselect()
      ]).then(([listResponse, treeResponse]) => {
        const allData = treeResponse.data || [];
        // 构建分类映射
        this.buildCategoryMap(allData);
        // 设置列表数据
        this.category68List = listResponse.rows;
        this.total = listResponse.total;
        // 构建树形数据
        const tree = this.buildTree(allData, 0);
        this.treeData = [{
          category68Id: 'root',
          category68Name: '全部68分类',
          children: tree
        }];
        // 默认只展开根节点，一级分类显示但折叠（向右箭头），二级及以下不显示
        this.defaultExpandedKeys = ['root'];
        // 构建父级选项（排除当前编辑的项）
        this.parentOptions = this.buildParentOptions(allData, this.form.category68Id);
        this.loading = false;
      }).catch(() => {
        this.loading = false;
      });
    },
    /** 加载树形数据 */
    loadTreeData() {
      treeselect().then(response => {
        const allData = response.data || [];
        // 构建分类映射
        this.buildCategoryMap(allData);
        const tree = this.buildTree(allData, 0);
        this.treeData = [{
          category68Id: 'root',
          category68Name: '全部68分类',
          children: tree
        }];
        // 默认只展开根节点，一级分类显示但折叠（向右箭头），二级及以下不显示
        this.defaultExpandedKeys = ['root'];
        // 构建父级选项（排除当前编辑的项）
        this.parentOptions = this.buildParentOptions(allData, this.form.category68Id);
      });
    },
    /** 构建分类映射 */
    buildCategoryMap(data) {
      this.categoryMap = {};
      data.forEach(item => {
        this.categoryMap[item.category68Id] = item.category68Name;
      });
    },
    /** 根据父分类ID获取父分类名称 */
    getParentCategoryName(parentId) {
      return this.categoryMap[parentId] || '';
    },
    /** 构建树形结构 */
    buildTree(data, parentId) {
      const tree = [];
      data.forEach(item => {
        if (item.parentId === parentId || (parentId === 0 && (item.parentId === null || item.parentId === 0))) {
          const children = this.buildTree(data, item.category68Id);
          if (children.length > 0) {
            item.children = children;
          }
          tree.push(item);
        }
      });
      return tree;
    },
    /** 构建父级选项 */
    buildParentOptions(data, excludeId) {
      const options = [{ category68Id: 0, category68Name: '顶级分类' }];
      data.forEach(item => {
        if (item.category68Id !== excludeId) {
          options.push(item);
        }
      });
      return options;
    },
    /** 树节点点击事件 */
    handleNodeClick(data) {
      if (data.category68Id !== 'root') {
        console.log('选中节点:', data);
        // 此处可添加筛选逻辑
      }
    },
    // 取消/关闭/X：先藏再异步 reset（方案 A）
    /** 打开编辑弹窗：先保证挂载，再用 open 显示（方案 A） */
    showEditDialog() {
      if (!this.editDialogMounted) {
        this.editDialogMounted = true;
        this.$nextTick(() => {
          requestAnimationFrame(() => {
            this.open = true;
          });
        });
        return;
      }
      this.open = true;
    },

    cancel() {
      this.open = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.reset();
        });
      });
    },
    // 表单重置
    reset() {
      this.form = {
        category68Id: null,
        parentId: 0,
        category68Code: null,
        category68Name: null,
        delFlag: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null
      };
      this.resetForm("form");
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.moreSearchTypes = this.loadMoreSearchDefaults();
      this.queryParams.category68Code = null;
      this.queryParams.category68Name = null;
      this.onMoreSearchTypesChange();
      this.handleQuery();
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.category68Id)
      this.single = selection.length!==1
      this.multiple = !selection.length
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.loadTreeData();
      this.showEditDialog();
      this.title = "添加68分类";
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const category68Id = row.category68Id || this.ids
      getCategory68(category68Id).then(response => {
        this.form = response.data;
        this.loadTreeData();
        this.showEditDialog();
        this.title = "修改68分类";
      });
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.category68Id != null) {
            updateCategory68(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            // 如果没有设置parentId，默认为0（顶级分类）
            if (this.form.parentId === null || this.form.parentId === undefined) {
              this.form.parentId = 0;
            }
            addCategory68(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              this.open = false;
              this.getList();
            });
          }
        }
      });
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const category68Ids = row.category68Id || this.ids;
      this.$modal.confirm('是否确认删除68分类编号为"' + category68Ids + '"的数据项？').then(() => {
        return delCategory68(category68Ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    category68Index({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
    },
    /** 状态修改 */
    handleStatusChange(row) {
      let text = row.delFlag === 0 ? "启用" : "禁用";
      this.$modal.confirm('确认要"' + text + '""' + row.category68Name + '"68分类吗？').then(() => {
        return updateCategory68(row);
      }).then(() => {
        this.$modal.msgSuccess(text + "成功");
        this.getList();
      }).catch(() => {
        row.delFlag = row.delFlag === 0 ? 1 : 0;
      });
    },
    /** 导出按钮操作 */
    handleExport() {
      const params = { ...this.queryParams };
      this.applyMoreSearchToQueryParams(params);
      this.download('foundation/category68/export', params, `category68_${new Date().getTime()}.xlsx`)
    }
  }
};
</script>

<style scoped>
.tree-card {
  margin-right: 15px;
  height: calc(100vh - 180px);
  overflow-y: auto;
}
.custom-tree-node {
  flex: 1;
  display: flex;
  align-items: center;
  font-size: 14px;
  padding: 3px 0;
}
.el-tree {
  background: transparent;
  padding: 10px;
}
::v-deep .local-modal-mask{
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

::v-deep .local-modal-content{
  background-color: #fff;
  padding: 24px;
  border-radius: 6px;
  min-width: 900px;
  width: 900px;
  max-width: 90vw;
  max-height: 90vh;
  overflow: auto;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
}

.dialog-footer {
  text-align: right;
  margin-top: 16px;
}
</style>

